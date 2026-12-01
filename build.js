// 올릴 앱 묶기: 기존 앱(/)과 새 그림 세트(/v2/)를 dist/ 폴더에 모은다
// 실행: node build.js           → dist/ + 놀이학교-앱.zip (Netlify 등에 직접 올릴 때)
//       node build.js --no-zip  → dist/ 만 (GitHub Pages 자동 배포에서 씀)
// reference/(문항지 사진), saves/(아이 기록), 서버·설명 파일은 넣지 않는다.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const ZIP = path.join(ROOT, '놀이학교-앱.zip');
const NO_ZIP = process.argv.includes('--no-zip');
const INCLUDE = ['index.html', 'manifest.webmanifest', 'sw.js', 'icon.svg', 'css', 'js', 'icons', 'data'];
const INCLUDE_V2 = ['index.html', 'manifest.webmanifest', 'sw.js', 'icon.svg', 'css', 'js', 'icons', 'data', 'images'];

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST);
for (const item of INCLUDE) fs.cpSync(path.join(ROOT, item), path.join(DIST, item), { recursive: true });
if (fs.existsSync(path.join(ROOT, 'v2'))) {
  for (const item of INCLUDE_V2) fs.cpSync(path.join(ROOT, 'v2', item), path.join(DIST, 'v2', item), { recursive: true });
}
// data/README.md 는 설명용이라 빼도 되지만, 올려도 해가 없어 그대로 둔다

// 새 버전을 올리면 폰이 새 파일을 받도록 오프라인 저장소 이름에 날짜를 붙인다
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
for (const sw of [path.join(DIST, 'sw.js'), path.join(DIST, 'v2', 'sw.js')]) {
  if (!fs.existsSync(sw)) continue;
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const CACHE = '([^']+)'/, `const CACHE = '$1-${stamp}'`));
}
// GitHub Pages가 _로 시작하는 폴더를 숨기지 않게
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

const count = dir => fs.readdirSync(dir, { withFileTypes: true }).reduce((n, d) => n + (d.isDirectory() ? count(path.join(dir, d.name)) : 1), 0);
if (NO_ZIP) {
  console.log(`완성: dist 폴더(파일 ${count(DIST)}개)`);
} else {
  fs.rmSync(ZIP, { force: true });
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${DIST}\\*' -DestinationPath '${ZIP}'`], { stdio: 'inherit' });
  } else {
    execFileSync('zip', ['-r', ZIP, '.'], { cwd: DIST, stdio: 'inherit' });
  }
  console.log(`완성: dist 폴더(파일 ${count(DIST)}개)와 ${path.basename(ZIP)}`);
  console.log('이 dist 폴더를 Netlify Drop(https://app.netlify.com/drop)에 끌어다 놓으면 https 주소가 생겨요.');
}
