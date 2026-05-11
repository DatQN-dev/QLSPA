const fs = require('fs');
const path = require('path');

const targetPath = path.join(__dirname, 'src', 'app', 'admin', 'kho_hang', 'page.tsx');
let content = fs.readFileSync(targetPath, 'utf8');

// 1. Thêm import
if (!content.includes('import styles from "./kho-hang.module.css";')) {
  content = content.replace(
    /import { LoaiHangHoa(.*) } from "src\/app\/types\/khoHangHoa";/,
    `import { LoaiHangHoa$1 } from "src/app/types/khoHangHoa";\nimport styles from "./kho-hang.module.css";`
  );
}

// 2. Wrap HTML thay tailwind wrap bang class kh-page
content = content.replace(
  /<div className="min-h-\[calc\(100vh-4rem\)\] bg-gradient-to-b from-slate-50 to-slate-100\/80 px-4 py-6 md:px-8">(\s*)<div className="mx-auto max-w-7xl space-y-6">(\s*)<header(.*?)>(\s*)<div className="pointer-events-none (.*?)><\/div>(\s*)<div className="relative">(\s*)<p className="(.*?)">SpaNew · Quản trị<\/p>(\s*)<h1 className="(.*?)">Kho hàng hóa<\/h1>(\s*)<p className="(.*?)">([^<]*)<\/p>(\s*)<\/div>(\s*)<\/header>\s*<div className={cardCls}>/g,
  `<div className={styles["kh-page"]}>
      <div className={styles["kh-flat"]}>
        <div className={styles["kh-header"]}>
          <h1 className={styles["kh-title"]}>Kho hàng hóa</h1>
          <p style={{ color: '#667085', margin: 0 }}>Theo dõi tồn kho, quản lý nhà phân phối, định mức dịch vụ và lịch sử xuất ráp hàng hóa.</p>
        </div>
        <div style={{ padding: '0 32px' }}>`
);

// Tab buttons container
content = content.replace(
  /<div className="flex flex-wrap gap-1 border-b border-slate-100 bg-slate-50\/80 p-2">/g,
  `<div className="flex flex-wrap gap-1 border-b border-slate-200 bg-white" style={{ paddingTop: '10px', paddingBottom: '16px' }}>`
);

// Tab button function
content = content.replace(
  /const tabBtn = \(id: TabId, label: string, icon: React\.ReactNode\) => \([\s\S]*?<\/button>\s*\);/g,
  `const tabBtn = (id: TabId, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setActiveTab(id)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 16px',
        fontWeight: activeTab === id ? 800 : 500,
        color: activeTab === id ? '#d82d8b' : '#667085',
        borderBottom: activeTab === id ? '3px solid #d82d8b' : '3px solid transparent',
        transition: 'all 0.2s', backgroundColor: 'transparent'
      }}
    >
      {icon}
      {label}
    </button>
  );`
);

// Replace tables
content = content.replace(
  /<table className="w-full min-w-\[720px\] text-left text-sm">([\s\S]*?)<\/table>/g,
  `<table className={styles["kh-table"]}>$1</table>`
);

content = content.replace(
  /<table className="w-full min-w-\[800px\] text-left text-sm">([\s\S]*?)<\/table>/g,
  `<table className={styles["kh-table"]}>$1</table>`
);

// Replace tr head
content = content.replace(
  /<tr className="border-b border-slate-200 bg-slate-50\/90 text-xs font-semibold uppercase tracking-wide text-slate-500">/g,
  `<tr>`
);


// Replace close tags
content = content.replace(
  /        <\/div>\s*<\/div>\s*<\/div>\s*\);/g,
  `        </div>
        </div>
      </div>
    </div>
  );`
);

fs.writeFileSync(targetPath, content, 'utf8');
console.log('✅ Đã chạy scipt refactor UI kho hàng page.tsx');
