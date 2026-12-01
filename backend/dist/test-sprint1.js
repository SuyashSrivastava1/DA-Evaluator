import http from 'http';
import { createApp } from './app.js';
import { checkDbConnection } from './config/db.js';
const results = [];
async function makeRequest(port, path, method = 'GET', headers = {}, body) {
    return new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : undefined;
        const reqHeaders = {
            ...headers,
        };
        if (payload) {
            reqHeaders['Content-Type'] = 'application/json';
            reqHeaders['Content-Length'] = Buffer.byteLength(payload).toString();
        }
        const req = http.request({
            hostname: '127.0.0.1',
            port,
            path,
            method,
            headers: reqHeaders,
        }, (res) => {
            let rawData = '';
            res.on('data', (chunk) => (rawData += chunk));
            res.on('end', () => {
                let data = rawData;
                try {
                    data = JSON.parse(rawData);
                }
                catch {
                    // keep as string
                }
                resolve({ status: res.statusCode || 500, data });
            });
        });
        req.on('error', reject);
        if (payload)
            req.write(payload);
        req.end();
    });
}
async function runTests() {
    console.log('🧪 Starting Sprint 1 Automated Endpoint & Auth Tests...\n');
    await checkDbConnection();
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = address.port;
    console.log(`📡 Test server running on port ${port}\n`);
    try {
        // Test 1: Health check
        {
            const res = await makeRequest(port, '/api/v1/health');
            const pass = res.status === 200 && res.data.status === 'healthy';
            results.push({ name: 'GET /api/v1/health', passed: pass });
        }
        // Test 2: Missing auth header on protected route
        {
            const res = await makeRequest(port, '/api/v1/auth/verify', 'POST');
            const pass = res.status === 401;
            results.push({
                name: 'POST /api/v1/auth/verify (Missing Auth Header -> 401)',
                passed: pass,
                details: `Status: ${res.status}`,
            });
        }
        // Test 3: Unauthorized external email domain
        {
            const res = await makeRequest(port, '/api/v1/auth/verify', 'POST', {
                Authorization: 'Bearer dev-token:Student:uid-bad:hacker@gmail.com:Bad Actor',
            });
            const pass = res.status === 403;
            results.push({
                name: 'POST /api/v1/auth/verify (Non-VIT Domain @gmail.com -> 403 Forbidden)',
                passed: pass,
                details: `Status: ${res.status}`,
            });
        }
        // Test 4: Student verification (@vitstudent.ac.in -> role Student)
        let studentToken = 'dev-token:Student:uid-stu-1:john.doe2022@vitstudent.ac.in:John Doe';
        {
            const res = await makeRequest(port, '/api/v1/auth/verify', 'POST', {
                Authorization: `Bearer ${studentToken}`,
            });
            const pass = res.status === 201 && res.data.user.role === 'Student';
            results.push({
                name: 'POST /api/v1/auth/verify (Student Domain -> role: Student)',
                passed: pass,
                details: `Role: ${res.data.user?.role}`,
            });
        }
        // Test 5: Teacher verification (@vit.ac.in -> role Teacher)
        let teacherToken = 'dev-token:Teacher:uid-prof-1:prof.raman@vit.ac.in:Prof. Raman';
        {
            const res = await makeRequest(port, '/api/v1/auth/verify', 'POST', {
                Authorization: `Bearer ${teacherToken}`,
            });
            const pass = (res.status === 200 || res.status === 201) && res.data.user.role === 'Teacher';
            results.push({
                name: 'POST /api/v1/auth/verify (Teacher Domain -> role: Teacher)',
                passed: pass,
                details: `Role: ${res.data.user?.role}`,
            });
        }
        // Test 6: Student registers registration number (PUT /api/v1/users/me/register)
        {
            const res = await makeRequest(port, '/api/v1/users/me/register', 'PUT', { Authorization: `Bearer ${studentToken}` }, { registration_number: '25BCE536' });
            const pass = res.status === 200 && res.data.user.registration_number === '25BCE536';
            results.push({
                name: 'PUT /api/v1/users/me/register (Student adds 25BCE536 -> 200 OK)',
                passed: pass,
                details: `Saved RegNo: ${res.data.user?.registration_number}`,
            });
        }
        // Test 7: Teacher tries to call student registration endpoint -> 403
        {
            const res = await makeRequest(port, '/api/v1/users/me/register', 'PUT', { Authorization: `Bearer ${teacherToken}` }, { registration_number: '25BCE999' });
            const pass = res.status === 403;
            results.push({
                name: 'PUT /api/v1/users/me/register (Teacher blocked from student reg -> 403)',
                passed: pass,
                details: `Status: ${res.status}`,
            });
        }
        // Test 8: Student tries to create class -> 403
        {
            const res = await makeRequest(port, '/api/v1/classes', 'POST', { Authorization: `Bearer ${studentToken}` }, {
                subject_name: 'Database Management Systems',
                subject_code: 'CSE2004',
                department: 'SCOPE',
            });
            const pass = res.status === 403;
            results.push({
                name: 'POST /api/v1/classes (Student blocked from creating class -> 403)',
                passed: pass,
                details: `Status: ${res.status}`,
            });
        }
        // Test 9: Teacher creates class -> 201 with unique join_code
        let createdJoinCode = '';
        {
            const res = await makeRequest(port, '/api/v1/classes', 'POST', { Authorization: `Bearer ${teacherToken}` }, {
                subject_name: 'Distributed Systems & Cloud Computing',
                subject_code: 'CSE3002',
                department: 'SCOPE',
            });
            createdJoinCode = res.data.class?.join_code || '';
            const pass = res.status === 201 &&
                res.data.success &&
                Boolean(createdJoinCode) &&
                res.data.class.subject_code === 'CSE3002';
            results.push({
                name: 'POST /api/v1/classes (Teacher creates class with Join Code)',
                passed: pass,
                details: `Created Join Code: ${createdJoinCode}`,
            });
        }
        // Test 10: Student joins with invalid join code -> 404
        {
            const res = await makeRequest(port, '/api/v1/classes/join', 'POST', { Authorization: `Bearer ${studentToken}` }, { join_code: 'INVALID-999' });
            const pass = res.status === 404;
            results.push({
                name: 'POST /api/v1/classes/join (Invalid Join Code -> 404)',
                passed: pass,
                details: `Status: ${res.status}`,
            });
        }
        // Test 11: Student joins class with valid code -> 201
        {
            const res = await makeRequest(port, '/api/v1/classes/join', 'POST', { Authorization: `Bearer ${studentToken}` }, { join_code: createdJoinCode });
            const pass = res.status === 201 && res.data.success;
            results.push({
                name: 'POST /api/v1/classes/join (Student joins with valid code -> 201)',
                passed: pass,
                details: `Enrolled in: ${res.data.class?.subject_name}`,
            });
        }
        // Test 12: Student duplicate join -> 409 Conflict
        {
            const res = await makeRequest(port, '/api/v1/classes/join', 'POST', { Authorization: `Bearer ${studentToken}` }, { join_code: createdJoinCode });
            const pass = res.status === 409;
            results.push({
                name: 'POST /api/v1/classes/join (Duplicate join -> 409 Conflict)',
                passed: pass,
                details: `Status: ${res.status}`,
            });
        }
        // Test 13: Teacher GET /api/v1/classes -> lists created class with enrolled_count
        {
            const res = await makeRequest(port, '/api/v1/classes', 'GET', {
                Authorization: `Bearer ${teacherToken}`,
            });
            const classes = res.data.classes || [];
            const target = classes.find((c) => c.join_code === createdJoinCode);
            const pass = res.status === 200 &&
                classes.length > 0 &&
                target &&
                target.enrolled_count === 1;
            results.push({
                name: 'GET /api/v1/classes (Teacher view includes enrolled_count: 1)',
                passed: Boolean(pass),
                details: `Classes: ${classes.length}, Enrolled: ${target?.enrolled_count}`,
            });
        }
        // Test 14: Student GET /api/v1/classes -> lists joined class with teacher info
        let createdClassId = '';
        {
            const res = await makeRequest(port, '/api/v1/classes', 'GET', {
                Authorization: `Bearer ${studentToken}`,
            });
            const classes = res.data.classes || [];
            const target = classes.find((c) => c.join_code === createdJoinCode);
            createdClassId = target?.class_id || '';
            const pass = res.status === 200 &&
                classes.length > 0 &&
                target &&
                target.teacher_name?.includes('Raman');
            results.push({
                name: 'GET /api/v1/classes (Student view includes teacher_name)',
                passed: Boolean(pass),
                details: `Joined classes: ${classes.length}, Teacher: ${target?.teacher_name}`,
            });
        }
        // Test 15: GET /api/v1/classes/:id -> Classroom Details
        {
            const res = await makeRequest(port, `/api/v1/classes/${createdClassId}`, 'GET', {
                Authorization: `Bearer ${teacherToken}`,
            });
            const pass = res.status === 200 && res.data.class?.join_code === createdJoinCode;
            results.push({
                name: 'GET /api/v1/classes/:id (Classroom View details)',
                passed: Boolean(pass),
                details: `Subject: ${res.data.class?.subject_name}`,
            });
        }
        // Test 16: GET /api/v1/classes/:id/students -> Enrolled Students Roster
        {
            const res = await makeRequest(port, `/api/v1/classes/${createdClassId}/students`, 'GET', {
                Authorization: `Bearer ${teacherToken}`,
            });
            const students = res.data.students || [];
            const pass = res.status === 200 && students.length === 1 && students[0].registration_number === '25BCE536';
            results.push({
                name: 'GET /api/v1/classes/:id/students (Enrolled student roster)',
                passed: Boolean(pass),
                details: `Students enrolled: ${students.length}, RegNo: ${students[0]?.registration_number}`,
            });
        }
        // Test 17: POST /api/v1/classes/:id/assignments -> Teacher creates assignment
        {
            const res = await makeRequest(port, `/api/v1/classes/${createdClassId}/assignments`, 'POST', { Authorization: `Bearer ${teacherToken}` }, {
                title: 'Distributed Consensus & Raft Protocol',
                description: 'Converse with AI to explore leader election edge cases',
                objectives: 'Leader election, log replication, network partitions',
            });
            const pass = res.status === 201 && res.data.success && res.data.assignment?.title.includes('Raft');
            results.push({
                name: 'POST /api/v1/classes/:id/assignments (Teacher publishes assignment)',
                passed: Boolean(pass),
                details: `Title: ${res.data.assignment?.title}`,
            });
        }
        // Test 18: GET /api/v1/classes/:id/assignments -> Lists class coursework
        {
            const res = await makeRequest(port, `/api/v1/classes/${createdClassId}/assignments`, 'GET', {
                Authorization: `Bearer ${studentToken}`,
            });
            const assignments = res.data.assignments || [];
            const pass = res.status === 200 && assignments.length === 1;
            results.push({
                name: 'GET /api/v1/classes/:id/assignments (Lists published coursework)',
                passed: Boolean(pass),
                details: `Assignments found: ${assignments.length}`,
            });
        }
    }
    finally {
        server.close();
    }
    // Print Summary Table
    console.log('='.repeat(70));
    console.log('               SPRINT 1 TEST EXECUTION SUMMARY');
    console.log('='.repeat(70));
    let passedCount = 0;
    for (const r of results) {
        const symbol = r.passed ? '✅ PASS' : '❌ FAIL';
        if (r.passed)
            passedCount++;
        console.log(`${symbol} | ${r.name.padEnd(52)} | ${r.details || ''}`);
    }
    console.log('='.repeat(70));
    console.log(`Total: ${results.length} | Passed: ${passedCount} | Failed: ${results.length - passedCount}`);
    console.log('='.repeat(70));
    if (passedCount !== results.length) {
        process.exit(1);
    }
}
runTests().catch((err) => {
    console.error('Fatal test runner error:', err);
    process.exit(1);
});
