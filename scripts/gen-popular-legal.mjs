// Writes legal/<key>/privacy.html and terms.html for the 20 "Popular apps"
// (E:/Flutter Project/Popular apps) and adds/updates their entries in
// legal/apps.json. Then run: node scripts/build-app-legal.mjs
//
// Facts come from each app's code: on-device storage (sqflite), no accounts,
// no Firebase/analytics, no in-app purchases, Google AdMob banner + full-screen
// ads with UMP consent (Settings → Ad privacy choices), Settings → Erase all
// data, in-app update checks (Google Play / App Store lookup).
import { readFile, writeFile, mkdir } from "node:fs/promises";

const ROOT = new URL("..", import.meta.url);
const p = (f) => new URL(f, ROOT);
const SRC = "E:/Flutter Project/Popular apps";
const DATE = "December 26, 2026";
const MAIL = "help.nxora@gmail.com";

// brand, tint, tintLine
const C = {
  red: ["#dc2626", "#fef2f2", "#fecaca"], rose: ["#e11d48", "#fff1f2", "#fecdd3"],
  green: ["#16a34a", "#f0fdf4", "#bbf7d0"], slate: ["#475569", "#f8fafc", "#cbd5e1"],
  sky: ["#0284c7", "#f0f9ff", "#bae6fd"], orange: ["#ea580c", "#fff7ed", "#fed7aa"],
  blue: ["#2563eb", "#eff6ff", "#bfdbfe"], teal: ["#0d9488", "#f0fdfa", "#99f6e4"],
  violet: ["#7c3aed", "#f5f3ff", "#ddd6fe"], emerald: ["#059669", "#ecfdf5", "#a7f3d0"],
  indigo: ["#4f46e5", "#eef2ff", "#c7d2fe"], cyan: ["#0891b2", "#ecfeff", "#a5f3fc"],
  amber: ["#d97706", "#fffbeb", "#fde68a"], fuchsia: ["#c026d3", "#fdf4ff", "#f5d0fe"],
  pink: ["#db2777", "#fdf2f8", "#fbcfe8"], purple: ["#9333ea", "#faf5ff", "#e9d5ff"],
  lime: ["#65a30d", "#f7fee7", "#d9f99d"], stone: ["#57534e", "#fafaf9", "#d6d3d1"],
};

const MEDIA_PERM = "<li><strong>Photos and files:</strong> to open the photos, songs or videos you choose, and to save finished videos to your gallery when you ask.</li>";
const NOTIF_PERM = "<li><strong>Notifications</strong> and <strong>run at startup</strong>: to show the reminders you set, and to restore them after your phone restarts. Notifications are off until you allow them.</li>";
const mediaTerms = (what) => `<h2>3. Your Photos, Music and Rights</h2>
      <ul>
        <li>You must own, or have permission to use, every photo, logo, song, video and text you add to ${what}. Do not use music or images that you do not have the rights to share.</li>
        <li>You are responsible for the videos you make and for where you post them. Do not create content that is illegal, hateful, harassing or that shows another person without their permission.</li>
        <li>Templates, effects and fonts included in the app may be used in the videos you make for personal and social-media use.</li>
      </ul>`;

const apps = [
  { key: "bloodpressurelog", name: "Blood Pressure Log", color: "red", health: "blood pressure and pulse readings", noBackup: true,
    stores: ["Blood pressure and pulse readings, with the date and time.", "Notes you add to a reading.", "Reminder times you set."],
    perms: [NOTIF_PERM], about: "track blood pressure and pulse readings, see charts, set reminders and export reports",
    terms3: `<h2>3. Not a Medical Device</h2>
      <ul>
        <li>Blood Pressure Log is a diary for readings you take with your own monitor. It does not measure blood pressure and is not a medical device.</li>
        <li>Categories, averages, charts and reports are for information only and are not a diagnosis. Always talk to a doctor about your readings, and do not change any medicine because of the app.</li>
        <li>If you have a very high reading, chest pain or other warning signs, get emergency medical help straight away.</li>
      </ul>` },
  { key: "periodtracker", name: "Period Tracker", color: "rose", health: "period days, symptoms and moods", noBackup: true,
    stores: ["Period days and cycle settings.", "Symptoms, moods and notes you log.", "Reminder times you set."],
    perms: [NOTIF_PERM], about: "log periods, symptoms and moods, see predictions and set reminders",
    terms3: `<h2>3. Predictions Are Estimates</h2>
      <ul>
        <li>Period, fertile window and ovulation predictions are estimates based on the dates you enter. Every body is different and predictions can be wrong.</li>
        <li>Period Tracker must <strong>not</strong> be used as a method of contraception or to plan a pregnancy, and it is not a medical device.</li>
        <li>Talk to a doctor about any health question, irregular cycles or pain.</li>
      </ul>` },
  { key: "stepcounter", name: "Step Counter", color: "green", health: "step totals, step goal, height and weight",
    stores: ["Daily step totals and your step goal.", "The height and weight you enter, used to estimate distance and calories."],
    perms: ["<li><strong>Physical activity:</strong> to count your steps with your phone’s motion sensor.</li>"],
    about: "count your steps, set a daily goal and see distance and calorie estimates",
    terms3: `<h2>3. Steps and Estimates</h2>
      <ul>
        <li>Step counts come from your phone’s motion sensor and can be missed or over-counted. Distance and calories are estimates.</li>
        <li>Step Counter is not a medical device. Talk to a doctor before starting a new exercise plan, and stop if you feel unwell.</li>
      </ul>` },
  { key: "calculator", name: "Smart Calculator", color: "slate", health: "BMI results you choose to keep",
    stores: ["Your calculation history.", "Exchange rates you enter yourself for currency conversion.", "BMI results you choose to keep."],
    perms: [], about: "do everyday and scientific calculations, convert units and currencies and check BMI",
    terms3: `<h2>3. Check Important Results</h2>
      <ul>
        <li>We try to make every calculation and conversion correct, but please double-check any result you use for money, work, building, medicine or study.</li>
        <li>Currency conversion uses the exchange rates you enter. The app does not supply live rates.</li>
        <li>BMI is a general estimate and is not medical advice.</li>
      </ul>` },
  { key: "qrscanner", name: "QR Scanner", color: "sky", camera: "scan QR codes and barcodes", mlkit: true,
    stores: ["Codes you scan and codes you create.", "Camera images are used only while scanning and are not kept."],
    perms: [], about: "scan and create QR codes and barcodes",
    terms3: `<h2>3. Scanned Codes and Links</h2>
      <ul>
        <li>A QR code can lead to any website, phone number, Wi-Fi network or payment. Check where a code goes before you open it, and never enter passwords or pay through a code you do not trust.</li>
        <li>We do not control, and are not responsible for, the content of codes, websites or apps that a code opens.</li>
      </ul>` },
  { key: "pdfscanner", name: "PDF Scanner", color: "orange", camera: "scan documents", mlkit: true,
    stores: ["Documents you scan and the PDF files you import or create."],
    perms: ["<li><strong>Photos and files:</strong> to import the pictures and PDF files you choose.</li>"],
    about: "scan documents with your camera and create, view and share PDF files",
    terms3: `<h2>3. Your Documents</h2>
      <ul>
        <li>Only scan documents that you own or have permission to copy. Do not use the app to copy ID cards, money or other documents where copying is not allowed.</li>
        <li>Scan quality depends on your camera and lighting. Check important scans before you send or rely on them.</li>
      </ul>` },
  { key: "documenteditor", name: "Document Editor", color: "blue",
    stores: ["Documents you write.", "Copies of the files you open in the app."],
    perms: ["<li><strong>Files:</strong> to open the documents you choose and to save or share them.</li>"],
    about: "write, open, edit and share documents",
    terms3: `<h2>3. Your Documents</h2>
      <ul>
        <li>You are responsible for what you write and for having the right to open and edit the files you use.</li>
        <li>Some formatting may change when a file made in another program is opened or saved. Keep a copy of important originals.</li>
      </ul>` },
  { key: "dailyorganizer", name: "Daily Organizer", color: "teal",
    stores: ["Tasks, notes and reminders you create."],
    perms: [NOTIF_PERM], about: "organise your day with tasks, notes and reminders",
    terms3: `<h2>3. Reminders</h2>
      <p>Reminders depend on your phone’s settings, battery saving and time zone. We cannot promise that every reminder will appear on time, so do not rely on the app alone for important appointments or medicine.</p>` },
  { key: "habittracker", name: "Habit Tracker", color: "violet",
    stores: ["Habits you create, the days you complete them and your streaks.", "Reminder times you set."],
    perms: [NOTIF_PERM], about: "build habits, track streaks and set reminders",
    terms3: `<h2>3. Reminders and Streaks</h2>
      <p>Reminders depend on your phone’s settings, battery saving and time zone, and may not always appear on time. Streaks and statistics are for your own motivation and have no monetary value.</p>` },
  { key: "expensemanager", name: "Expense Manager", color: "emerald",
    stores: ["Income and expenses you enter, with categories and notes.", "Your budget."],
    extraStore: "Expense Manager does not connect to any bank, card or payment account.",
    perms: [], about: "record income and expenses, set a budget and see reports",
    terms3: `<h2>3. Not Financial Advice</h2>
      <ul>
        <li>Expense Manager is a personal record book. It does not connect to any bank, does not make payments and is not financial, tax or investment advice.</li>
        <li>Totals and reports are only as accurate as the amounts you enter. Check important figures against your bank statements.</li>
      </ul>` },
  { key: "resumebuilder", name: "Resume Builder", color: "indigo",
    stores: ["Resumes you write, including the contact details, work history and education you enter.", "A photo, if you add one to a resume."],
    perms: ["<li><strong>Photos:</strong> to add the profile photo you choose to a resume.</li>"],
    about: "create resumes from templates and export them as PDF",
    terms3: `<h2>3. Your Resume</h2>
      <ul>
        <li>You are responsible for making sure everything in your resume is true and up to date.</li>
        <li>We do not guarantee any interview, job offer or result from using the app or its templates.</li>
      </ul>` },
  { key: "listplanner", name: "To-Do Planner", color: "cyan",
    stores: ["Lists and their items.", "Your week plan."],
    perms: [], about: "make to-do lists, checklists and a weekly plan",
    terms3: `<h2>3. Your Lists</h2>
      <p>To-Do Planner helps you organise tasks, but you remain responsible for your own plans and deadlines. Keep important information backed up.</p>` },
  { key: "mathsolver", name: "Math Solver", color: "amber",
    stores: ["Problems you solve and your practice scores."],
    perms: [], about: "solve math problems step by step and practise",
    terms3: `<h2>3. Answers and Learning</h2>
      <ul>
        <li>We try to make every answer and step correct, but mistakes can happen. Check important answers yourself.</li>
        <li>Use Math Solver to learn and practise. Follow your school’s rules, and do not use the app to cheat in tests or exams.</li>
      </ul>` },
  { key: "studynotes", name: "Study Notes", color: "lime",
    stores: ["Notes you write.", "Quiz cards you create and your quiz results."],
    perms: [], about: "write study notes, make quiz cards and test yourself",
    terms3: `<h2>3. Your Notes</h2>
      <p>You are responsible for the notes and quiz cards you create and for having the right to copy any text you add from books or other sources. Results and scores are for your own practice.</p>` },
  { key: "travelplanner", name: "Travel Planner", color: "stone",
    stores: ["Trips, day plans, packing lists and notes.", "The names of travel companions you enter, and shared costs."],
    perms: [], about: "plan trips, make packing lists and split shared costs",
    terms3: `<h2>3. Plans and Shared Costs</h2>
      <ul>
        <li>Travel Planner does not book tickets or hotels and does not make or receive payments. Check times, prices and travel rules with the official provider.</li>
        <li>Shared-cost totals are based on the amounts you enter. Only add other people’s names with their permission.</li>
      </ul>` },
  { key: "musicvideo", name: "Music Video Maker", color: "fuchsia", media: true,
    stores: ["Your projects, with copies of the photos and songs you choose."],
    perms: [MEDIA_PERM], about: "make music videos from your photos and songs", terms3: mediaTerms("Music Video Maker") },
  { key: "photovideo", name: "Photo Video Maker", color: "pink", media: true,
    stores: ["Your projects, with copies of the photos and songs you choose."],
    perms: [MEDIA_PERM], about: "turn your photos into videos with music", terms3: mediaTerms("Photo Video Maker") },
  { key: "intromaker", name: "Intro Maker", color: "purple", media: true,
    stores: ["Your projects, with copies of the logos, photos and songs you choose."],
    perms: [MEDIA_PERM], about: "make video intros with your logo, text and music",
    terms3: mediaTerms("Intro Maker").replace("</ul>", "  <li>Only use logos and brand names that you own or have permission to use.</li>\n      </ul>") },
  { key: "storymaker", name: "Story Maker", color: "rose", media: true,
    stores: ["Your projects, with copies of the photos and songs you choose."],
    perms: [MEDIA_PERM], about: "make stories and short videos for social media", terms3: mediaTerms("Story Maker") },
  { key: "mediaconverter", name: "Media Converter", color: "indigo", media: true,
    stores: ["Working copies of the audio and video files you choose, and the finished files."],
    extraStore: "Converting happens on your device; your files are not uploaded.",
    perms: ["<li><strong>Files and media:</strong> to open the audio and video files you choose, and to save converted files when you ask.</li>"],
    about: "convert, compress and trim audio and video files",
    terms3: `<h2>3. Your Files and Rights</h2>
      <ul>
        <li>Only convert files that you own or have permission to use. Do not use the app to copy or share music, films or other content against copyright law.</li>
        <li>Converting can reduce quality. Keep your original files until you have checked the result.</li>
      </ul>` },
];

const mail = (name, what) => `mailto:${MAIL}?subject=${encodeURIComponent(name + " " + what)}`;

function privacy(a) {
  const n = a.name;
  const healthWord = a.key === "stepcounter" ? "fitness" : "health";
  const sec = [];
  sec.push(["Information Stored on Your Device", `<ul>
        ${a.stores.map((s) => `<li>${s}</li>`).join("\n        ")}
      </ul>
      <p>All of this is stored <strong>only on your device</strong>, and we cannot see it.${a.extraStore ? " " + a.extraStore : ""} It leaves your device only when you share, export or save it somewhere yourself${a.noBackup ? "" : ", or when your device’s own backup service (such as Google or iCloud backup) includes app data"}.${a.noBackup ? ` On Android, ${n} is excluded from app backup, so your records are not copied to Google backup.` : ""}</p>`]);
  sec.push(["No Account Needed", `<p>${n} has no sign-in and no user accounts, and we have no servers for this app. You do not give us your name, email address or phone number to use it.</p>`]);
  if (a.health) sec.push([a.key === "stepcounter" ? "Fitness Information" : "Health Information", `<p>${n} can hold ${healthWord} information: ${a.health}. It is used only to show you your own records${a.key === "calculator" ? " and results" : ", totals and estimates"}. We do not receive it, sell it or use it for advertising, and the app does not pass it to Google AdMob or any other company.</p>`]);
  const perms = [];
  if (a.camera) perms.push(`<li><strong>Camera:</strong> to ${a.camera}. Off until you allow it.</li>`);
  perms.push(...a.perms);
  perms.push("<li><strong>Internet:</strong> for ads, consent choices, update checks and links you open.</li>");
  sec.push(["Permissions", `<p>${n} only asks for what it needs:</p>
      <ul>
        ${perms.join("\n        ")}
      </ul>
      <p>You can refuse or withdraw a permission in your phone’s settings; the feature that needs it will then not work. ${n} does not ask for your precise location, contacts or microphone.</p>`]);
  sec.push(["Advertising (Google AdMob)", `<p>${n} is free and is paid for by banner and full-screen ads served by Google AdMob. When you are online, Google may collect your IP address (which can be used to estimate your general location), device identifiers such as the advertising ID, app and ad interactions, and diagnostic information. Google and its partners use this to show and measure ads, to prevent fraud and, where allowed, to personalise ads.</p>
      <ul>
        <li>Where the law requires it, the app asks for your consent before ads are requested. You can change your answer at any time in <em>Settings → Ad privacy choices</em>, when that option is shown.</li>
        <li>On Android you can delete or reset your advertising ID in your phone’s privacy or Google settings. On iOS you can control tracking in <em>Settings → Privacy &amp; Security → Tracking</em>.</li>
        <li>What you save in the app is never shared with ad networks.</li>
      </ul>
      <p>Google’s use of advertising data is described at <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener">policies.google.com/technologies/ads</a>.</p>`]);
  const other = [];
  if (a.mlkit) other.push("<li><strong>Scanning (Android):</strong> uses Google ML Kit. Images are processed on your device, but Google may receive device, app, performance and usage information about the scanner.</li>");
  other.push("<li><strong>Update checks:</strong> the app asks Google Play or the Apple App Store whether a newer version exists. The store receives the app’s identifier and technical data such as your IP address.</li>");
  other.push("<li><strong>App stores:</strong> Google and Apple handle downloads under their own privacy policies and may give us statistics and crash reports that do not contain your content.</li>");
  other.push(`<li><strong>Links:</strong> websites you open from the app${a.key === "qrscanner" ? " or from a scanned code" : ""} have their own privacy policies.</li>`);
  sec.push(["Other Services", `<ul>
        ${other.join("\n        ")}
      </ul>
      <p>${n} does not use Firebase, Google Analytics or any other analytics service, and it has no in-app purchases.</p>`]);
  sec.push(["When You Email Us", `<p>If you write to our support address, we receive your email address and whatever you include. We use it only to answer you, and keep it only as long as needed for that or as the law requires.${a.health ? ` Please do not send ${healthWord} information by email.` : ""}</p>`]);
  sec.push(["Sharing and Selling", `<p>We do not sell the content you save, and we cannot share it because we do not receive it. Advertising data is collected by Google as described above. Some laws may call this “sharing” or “selling” data for advertising; you can use the ad choices above to opt out.</p>`]);
  sec.push(["Keeping and Deleting Your Data", `<ul>
        <li>Your content stays on your device until you delete it. You can delete single items in the app, use <em>Settings → Erase all data</em>, or uninstall the app.</li>
        <li>Files you exported, shared or saved to your gallery${a.noBackup ? "" : ", and copies in device backups,"} must be deleted separately.</li>
        <li>Because ${n} has no accounts, we hold no personal data about you on our servers to delete. Data held by Google is kept under Google’s policies.</li>
      </ul>`]);
  sec.push(["Security", `<p>Your content is kept in storage that your device reserves for each app. ${n} has no password of its own, so anyone who can unlock your phone can open it: please use a screen lock. Backup files you export are not encrypted, so keep them safe. Network traffic uses HTTPS.</p>`]);
  sec.push(["Children", `<p>${n} is not directed at children under 13, and we do not knowingly collect personal information from them. If you believe a child has sent us personal information, email <a href="mailto:${MAIL}">${MAIL}</a> and we will delete it. Where the law sets a higher age for consent, a parent or guardian must agree.</p>`]);
  sec.push(["Your Rights", `<p>Depending on where you live, including under India’s Digital Personal Data Protection Act, 2023 and the EU/UK GDPR, you may have the right to access, correct, delete or receive a copy of your personal data, to withdraw consent (for example to personalised ads) and to complain to a data protection authority. You can view, export and delete your content in the app yourself. For anything else, email us; for data held by Google, use Google’s privacy tools.</p>`]);
  sec.push(["Changes to This Policy", `<p>If this policy changes, we will update the date at the top of this page. If the app starts to collect new kinds of data, we will update this page first and ask for your consent where the law requires it.</p>`]);
  sec.push(["Contact Us", `<p class="note"><strong>Nexora Studios</strong><br />Email: <a href="${mail(n, "privacy")}">${MAIL}</a><br />Website: <a href="https://nexorastudios18.github.io/">nexorastudios18.github.io</a></p>
      <p>This policy covers the ${n} app only. Our other apps and games are covered by their own policies and the <a href="https://nexorastudios18.github.io/privacy-policy.html">Nexora Studios Privacy Policy</a>.</p>`]);

  const short = `everything you ${a.media ? "create and add" : "enter"} in ${n} stays on your device. There is no account, and we have no servers for this app and never receive your content. The app is free and shows ads from Google AdMob, which collects some device and usage data. We do not sell your data. Questions: <a href="${mail(n, "privacy")}">${MAIL}</a>.`;
  return `    <article class="policy panel">
      <p>This Privacy Policy explains what information the <strong>${n}</strong> app (“${n}” or “the app”) for Android and iOS collects, why, and the choices you have. ${n} is developed and published by Nexora Studios (“we”, “us” or “our”).</p>
      <p><strong>In short:</strong> ${short}</p>

${sec.map(([h, b], i) => `      <h2>${i + 1}. ${h}</h2>\n      ${b}`).join("\n\n")}
    </article>
`;
}

function terms(a) {
  const n = a.name;
  const t3 = a.terms3.replace(/<h2>3\. /, "<h2>");
  const h3 = t3.match(/<h2>(.*?)<\/h2>/)[1];
  const b3 = t3.replace(/<h2>.*?<\/h2>\s*/, "");
  const sec = [
    ["Who Can Use the App", `<p>You must be at least 13 years old to use ${n}. If you are under 18, or under the age of majority where you live, you may use the app only with the permission of a parent or legal guardian, who agrees to these Terms on your behalf.</p>`],
    ["License to Use the App", `<p>Subject to these Terms, we give you a personal, limited, non-exclusive, non-transferable and revocable license to install and use ${n} on devices you own or control, for your own personal, non-commercial use.</p>
      <p>You may not copy, modify, distribute, sell, rent or sublicense the app; reverse engineer or decompile it except where the law allows; or remove copyright or other notices.</p>`],
    [h3, b3],
    ["Your Data", `<p>What you ${a.media ? "create" : "enter"} in ${n} is saved only on your device. It will be lost if you use <em>Settings → Erase all data</em>, clear the app’s data, uninstall the app or change your phone without exporting it, and we cannot restore it. Please export or back up anything important. See the <a href="privacy-policy.html">${n} Privacy Policy</a>.</p>`],
    ["Free App and Advertising", `<p>${n} is free and has no in-app purchases. It is supported by advertisements from Google AdMob. We are not responsible for the content of ads or for the products, services or websites they promote. Any dealings with advertisers are between you and the advertiser.</p>`],
    ["Rules of Use", `<p>You agree not to use the app for any illegal purpose; store or share content that is illegal or that you have no right to use; interfere with or try to bypass the app’s ad or security systems; or use modified versions of the app or automated tools.</p>`],
    ["Intellectual Property", `<p>${n}, including its software, design, graphics, icons${a.media ? ", templates, effects" : ""} and the name “Nexora Studios”, is owned by Nexora Studios or its licensors and protected by copyright, trademark and other laws. You keep the rights to your own content. Except for the limited license in these Terms, no rights are given to you.</p>`],
    ["Third-Party Services", `<p>The app uses third-party services such as Google AdMob${a.mlkit ? ", Google ML Kit" : ""} and the app store. Your use of those services is governed by their own terms and privacy policies, and we are not responsible for them.</p>`],
    ["Updates and Availability", `<p>We may update, change, suspend or stop the app or any feature at any time, with or without notice. Some updates may be required to keep using the app.</p>`],
    ["Termination", `<p>You may stop using the app at any time by uninstalling it. We may end your right to use the app if you break these Terms.</p>`],
    ["Disclaimer of Warranties", `<p>${n} is provided “as is” and “as available”, without warranties of any kind, either express or implied, including warranties of accuracy and fitness for a particular purpose. We do not guarantee that the app will always work correctly, without errors or without interruption.</p>`],
    ["Limitation of Liability", `<p>To the fullest extent permitted by law, Nexora Studios will not be liable for any indirect, incidental, special or consequential damages, or for any loss of data, arising from your use of the app. Because ${n} is free, our total liability to you for any claim will not exceed USD 50. Nothing in these Terms limits liability that cannot be limited by law.</p>`],
    ["Indemnity", `<p>You agree to defend, indemnify and hold harmless Nexora Studios from any claims, losses, damages and expenses (including reasonable legal fees) arising from your breach of these Terms or misuse of the app.</p>`],
    ["Governing Law and Disputes", `<p>These Terms are governed by the laws of India, without regard to its conflict of law rules. Any dispute arising out of or relating to these Terms or the app will be subject to the exclusive jurisdiction of the competent courts in India. Before starting any legal proceedings, you agree to first contact us at <a href="mailto:${MAIL}">${MAIL}</a> so that we can try to resolve the dispute informally within 30 days.</p>`],
    ["Changes to These Terms", `<p>We may change these Terms from time to time. When we do, we will update the date at the top of this page. Continuing to use the app after the changes means you accept the updated Terms.</p>`],
    ["Contact Us", `<p class="note"><strong>Nexora Studios</strong><br />Email: <a href="${mail(n, "terms")}">${MAIL}</a><br />Website: <a href="https://nexorastudios18.github.io/">nexorastudios18.github.io</a></p>
      <p>These Terms cover the ${n} app only.</p>`],
  ];
  return `    <article class="policy panel">
      <p>These Terms and Conditions (“Terms”) are an agreement between you and Nexora Studios (“we”, “us” or “our”) for your use of the <strong>${n}</strong> app (“${n}” or “the app”), which lets you ${a.about}.</p>
      <p><strong>Please read these Terms carefully.</strong> By downloading, installing or using ${n}, you agree to these Terms and to the <a href="privacy-policy.html">${n} Privacy Policy</a>. If you do not agree, please do not use the app.</p>

${sec.map(([h, b], i) => `      <h2>${i + 1}. ${h}</h2>\n      ${b}`).join("\n\n")}
    </article>
`;
}

const cfgFile = p("legal/apps.json");
const cfg = JSON.parse(await readFile(cfgFile, "utf8"));
for (const a of apps) {
  await mkdir(p(`legal/${a.key}/`), { recursive: true });
  await writeFile(p(`legal/${a.key}/privacy.html`), privacy(a));
  await writeFile(p(`legal/${a.key}/terms.html`), terms(a));
  const [brand, tint, tintLine] = C[a.color];
  const old = cfg.find((x) => x.key === a.key);
  const entry = {
    key: a.key, name: a.name, short: a.name, package: `com.nexora.${a.key}`,
    icon: `${SRC}/${a.key}/tool/icon/icon.png`, ios: null,
    effective: old?.effective ?? DATE, updated: DATE, brand, tint, tintLine,
    privacyDesc: `Privacy Policy for ${a.name} by Nexora Studios. No account, your data stays on your device, ads by Google AdMob.`,
    termsDesc: `Terms and Conditions for ${a.name} by Nexora Studios.`,
  };
  if (old) Object.assign(old, entry); else cfg.push(entry);
}
await writeFile(cfgFile, JSON.stringify(cfg, null, 2) + "\n");
console.log(`wrote ${apps.length} apps`);
