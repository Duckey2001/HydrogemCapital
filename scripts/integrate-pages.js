const fs = require('fs');
const path = require('path');

const root = __dirname;
const dashboardPages = new Set([
  'deshboard.html', 'wallet.html', 'deposit.html', 'withdraw.html', 'investmentPlan.html',
  'invest.html', 'moneyTrack.html', 'totalInvestment.html', 'referal.html', 'rewards.html',
  'settingss.html', 'support.html', 'helpCenter.html', 'howItworks.html', 'badging.html',
  'bronze.html', 'changePassword.html', 'withdrawNow.html', 'withdrawAccount.html',
  'walletExchange.html', 'money.html', 'liveTickets.html', 'currency.html',
  'trackInvestment.html', 'withdrawFunds.html', 'depositAndwithdrew.html'
]);
const publicPages = new Set(['about.html', 'services.html', 'works.html', 'testimonial.html', 'contact.html', 'index.html']);

const replacements = [
  ['href="styling.css"', 'href="css/Styling.css"'],
  ['href="../css/styling.css"', 'href="css/Styling.css"'],
  ['href="../css/Styling.css"', 'href="css/Styling.css"'],
  ['href="../css/style3.css"', 'href="css/style3.css"'],
  ['href="style3.css"', 'href="css/style3.css"'],
  ['/admin/dashboard.html', 'adminDashboard.html'],
  ['investments.html', 'investmentPlan.html'],
  ['--primary-color: #00b4d8', '--primary-color: #face34'],
  ['--primary-dark: #0077b6', '--primary-dark: #d4a820'],
  ['--secondary-color: #1E2A38', '--secondary-color: #0f132d'],
  ['--background-dark: #0A0F17', '--background-dark: #0a0e1f'],
  ['--accent-color: #48cae4', '--accent-color: #6dcff6'],
  ['--accent-color: #0096c7', '--accent-color: #6dcff6'],
  ['href="dashboard.html"', 'href="deshboard.html"'],
  ['how-it-works.html', 'howItworks.html'],
];

const files = fs.readdirSync(root).filter(f => f.endsWith('.html'));

files.forEach(name => {
  const filePath = path.join(root, name);
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  replacements.forEach(([from, to]) => {
    if (content.includes(from)) {
      content = content.split(from).join(to);
      changed = true;
    }
  });

  if (dashboardPages.has(name) && !content.includes('dashboard-theme.css')) {
    if (content.includes('</style>')) {
      content = content.replace(
        /<\/style>\s*<\/head>/,
        '</style>\n    <link rel="stylesheet" href="css/theme-tokens.css">\n    <link rel="stylesheet" href="css/dashboard-theme.css">\n</head>'
      );
      changed = true;
    }
    if (!content.includes('app-common.js')) {
      content = content.replace('</body>', '    <script src="js/app-common.js"></script>\n</body>');
      changed = true;
    }
  }

  if (publicPages.has(name)) {
    if (!content.includes('public-nav.css') && content.includes('css/responsive.css')) {
      content = content.replace(
        '<link rel="stylesheet" href="css/responsive.css">',
        '<link rel="stylesheet" href="css/responsive.css">\n    <link rel="stylesheet" href="css/public-nav.css">'
      );
      changed = true;
    }
    if (!content.includes('app-common.js')) {
      content = content.replace('</body>', '    <script src="js/app-common.js"></script>\n</body>');
      changed = true;
    }
    if (name !== 'index.html' && !content.includes('adminLogin.html')) {
      content = content.replace(
        '<a href="about.html">About</a>',
        '<a href="about.html">About</a>\n        <a class="admin-login" href="adminLogin.html">LogIn as Admin</a>'
      );
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated:', name);
  }
});

console.log('Done.');
