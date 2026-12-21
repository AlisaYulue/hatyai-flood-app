// วางไฟล์นี้ในโฟลเดอร์ frontend-nextjs-13-student แล้วรัน: node fix-admin.js
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'pages', 'admin.jsx');

const original = fs.readFileSync(file, 'utf8');
const crlf = original.includes('\r\n');
let code = original.replace(/\r\n/g, '\n');
const failed = [];

// แก้ทีละจุด: ถ้าแก้ไว้แล้ว (เจอ done) จะข้าม
function step(name, done, pattern, replacer) {
    if (done.test(code)) return;
    if (!pattern.test(code)) return failed.push(name);
    code = code.replace(pattern, replacer);
}

step('import', /import LocationEditor /,
    /import AdminHelpTab from '\.\.\/component\/AdminHelpTab';/,
    (m) => `${m}\nimport LocationEditor from '../component/LocationEditor';`);

step('ดึงคำขอช่วยเหลือ', /fetch\('\/api\/admin\/help-requests'/,
    /fetch\('\/api\/help-requests'(, \{ headers: authHeaders\(\) \}\);\s*if \(!res\.ok\) return;\s*)const data = await res\.json\(\);/,
    (m, middle) => `fetch('/api/admin/help-requests'${middle}const data = (await res.json()).requests;`);

step('นับคำขอ', /!\['resolved', 'rejected'\]\.includes\(r\.status\)\);/,
    /const open = helpRequests\.filter\([^\n]*\);/,
    () => `const open = helpRequests.filter((r) => !['resolved', 'rejected'].includes(r.status));`);

for (const name of ['Reports', 'Contact']) {
    step(`load${name}`, new RegExp(`const load${name} = useCallback\\(async \\(silent\\)`),
        new RegExp(`(const load${name} = useCallback\\(async \\()(\\) => \\{[\\s\\S]*?)setLoading${name}\\(true\\);`),
        (m, head, body) => `${head}silent${body}if (!silent) setLoading${name}(true);`);
}

step('รีเฟรชอัตโนมัติ', /loadReports\(true\); loadContact\(true\);/,
    /[ \t]*\/\/ ดึงคำขอทุก 20 วินาที/,
    (m) => `    // ดึงรายงานและข้อความใหม่ทุก 20 วินาที
    useEffect(() => {
        if (!adminKey) return;
        const t = setInterval(() => { loadReports(true); loadContact(true); }, 20000);
        return () => clearInterval(t);
    }, [adminKey, loadReports, loadContact]);

${m}`);

step('ปุ่มดินสอ', /<LocationEditor /,
    /<div>(\s*)(<h3 [^>]*>\{c\.name\}<\/h3>)(\s*)<\/div>/,
    (m, a, h3, b) => `<div className="flex items-start justify-between gap-3">${a}${h3}${a}<LocationEditor center={c} authHeaders={authHeaders} onSaved={loadEvac} onUnauthorized={handleUnauthorized} showToast={showToast} />${b}</div>`);

if (failed.length) {
    console.log('ยังไม่ได้แก้ไฟล์ เพราะหาจุดเหล่านี้ไม่เจอ: ' + failed.join(', '));
    process.exit(1);
}
fs.writeFileSync(file + '.bak', original);
fs.writeFileSync(file, crlf ? code.replace(/\n/g, '\r\n') : code);
console.log('แก้ pages/admin.jsx เรียบร้อย (ไฟล์เดิมอยู่ที่ pages/admin.jsx.bak)');
