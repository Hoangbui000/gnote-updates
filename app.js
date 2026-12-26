const get = id => document.getElementById(id);
const INVITE_RE = /^(?:[A-F0-9]{32}|[A-Z0-9]{6})$/;
const PORTAL_BASE = 'https://hoangbui000.github.io/gnote-updates/';
const isAndroid = /Android/i.test(navigator.userAgent);
const isWindows = /Windows/i.test(navigator.userAgent);

let currentInvite = '';
let toastTimer;

function showToast(message) {
  const toast = get('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2800);
}

function readInviteCode() {
  const hashParams = new URLSearchParams(location.hash.slice(1));
  const queryParams = new URLSearchParams(location.search);
  const raw = (hashParams.get('invite') || queryParams.get('invite') || '').trim().toUpperCase();
  if (INVITE_RE.test(raw)) return raw;
  if (queryParams.get('resume') === '1') {
    const saved = (localStorage.getItem('gnote_pending_invite') || '').toUpperCase();
    if (INVITE_RE.test(saved)) return saved;
  }
  return '';
}

function inviteAppUrl(code) {
  return 'gnote://invite/' + code;
}

function inviteFallbackUrl(code) {
  return location.origin + location.pathname + '?fallback=1#invite=' + code;
}

function inviteIntentUrl(code) {
  const fallback = encodeURIComponent(inviteFallbackUrl(code));
  return 'intent://invite/' + code + '#Intent;scheme=gnote;package=com.gnote.gnote;S.browser_fallback_url=' + fallback + ';end';
}

function showInvite() {
  const code = readInviteCode();
  const card = get('invite');
  if (!code) {
    currentInvite = '';
    card.hidden = true;
    return;
  }
  currentInvite = code;
  try { localStorage.setItem('gnote_pending_invite', code); } catch {}
  card.hidden = false;

  const openBtn = get('open');
  const status = get('invite-status');
  const queryParams = new URLSearchParams(location.search);
  const isFallback = queryParams.get('fallback') === '1';

  openBtn.href = isAndroid ? inviteIntentUrl(code) : inviteAppUrl(code);

  if (isFallback) {
    status.textContent = 'Chưa tìm thấy GNote trên máy. Tải GNote bên dưới, cài xong bấm Mở trong GNote để vào ghi chú được chia sẻ.';
    return;
  }

  if (isAndroid) {
    status.textContent = 'Đang mở GNote trên điện thoại… Nếu chưa cài, trình duyệt sẽ giữ bạn tại trang tải này.';
    setTimeout(() => {
      if (currentInvite === code) {
        location.href = inviteIntentUrl(code);
      }
    }, 120);
  } else {
    status.textContent = 'Đang mở GNote trên máy tính…';
    setTimeout(() => {
      if (currentInvite !== code) return;
      location.href = inviteAppUrl(code);
      setTimeout(() => {
        if (document.visibilityState === 'visible' && currentInvite === code) {
          status.textContent = isWindows
            ? 'Chưa mở được GNote trên máy tính? Hãy tải GNote bên dưới hoặc sao chép liên kết mời và dán vào mục Mở lời mời trong GNote.'
            : 'Chưa tìm thấy GNote trên thiết bị. Tải GNote bên dưới, cài xong bấm Mở trong GNote để vào ghi chú được chia sẻ.';
        }
      }, 1600);
    }, 120);
  }
}

showInvite();
addEventListener('hashchange', showInvite);

get('copy-invite-btn').addEventListener('click', async () => {
  if (!currentInvite) return;
  const link = PORTAL_BASE + '#invite=' + currentInvite;
  const input = get('manual-copy');
  try {
    await navigator.clipboard.writeText(link);
    input.hidden = true;
    showToast('Đã sao chép liên kết mời.');
  } catch {
    input.value = link;
    input.hidden = false;
    input.select();
    showToast('Hãy sao chép liên kết đã chọn.');
  }
});

const catalog = new URL('versions.json', location.href);
get('copy-manifest-btn').addEventListener('click', async () => {
  const input = get('manual-copy');
  try {
    await navigator.clipboard.writeText(catalog.href);
    input.hidden = true;
    showToast('Đã sao chép liên kết OTA.');
  } catch {
    input.value = catalog.href;
    input.hidden = false;
    input.select();
    showToast('Hãy sao chép liên kết đã chọn.');
  }
});

function appendNotes(list, notes) {
  for (const note of notes) {
    const item = document.createElement('li');
    item.textContent = note;
    list.append(item);
  }
}

async function loadVersions() {
  const response = await fetch(catalog, {cache: 'no-store'});
  if (!response.ok) throw new Error();
  const versions = (await response.json()).sort((a,b) => b.buildNumber - a.buildNumber);
  const title = get('latest-title');
  if (!versions.length) {
    title.textContent = 'Chưa có bản APK công khai.';
    return;
  }
  for (const entry of versions) {
    const v = entry.version;
    if (!/^\d+\.\d+\.\d+$/.test(v) ||
        entry.downloadUrl !== 'https://github.com/Hoangbui000/gnote-updates/releases/download/v' + v + '/GNote-v' + v + '.apk' ||
        !Array.isArray(entry.releaseNotes)) throw new Error();
  }

  const [latest, ...previous] = versions;
  title.textContent = 'GNote v' + latest.version + ' (Build ' + latest.buildNumber + ')';
  get('latest-date').textContent = latest.releaseDate.split('-').reverse().join('/');
  get('latest-size').textContent = (latest.fileSizeBytes / 1048576).toFixed(1) + ' MB';
  get('badges').hidden = false;
  appendNotes(get('latest-notes'), latest.releaseNotes);
  get('release-details').hidden = !latest.releaseNotes.length;
  const download = get('download-apk-btn');
  download.href = latest.downloadUrl;
  download.textContent = 'Tải Android v' + latest.version;
  download.hidden = false;

  const desktopInfo = latest.desktop && typeof latest.desktop.installerUrl === 'string'
    ? latest.desktop
    : null;
  const desktopBtn = get('download-desktop-btn');
  if (desktopBtn && desktopInfo) {
    const fileName = desktopInfo.installerFileName || ('GNote-v' + (desktopInfo.version || latest.version) + '-Setup.exe');
    desktopBtn.href = desktopInfo.installerUrl;
    desktopBtn.download = fileName;
    desktopBtn.textContent = 'Tải Windows v' + (desktopInfo.version || latest.version);
    desktopBtn.hidden = false;
  }

  const inviteDownload = get('invite-download');
  if (inviteDownload) {
    if (isWindows && desktopInfo) {
      const fileName = desktopInfo.installerFileName || ('GNote-v' + (desktopInfo.version || latest.version) + '-Setup.exe');
      inviteDownload.href = desktopInfo.installerUrl;
      inviteDownload.download = fileName;
      inviteDownload.textContent = 'Tải Windows v' + (desktopInfo.version || latest.version);
    } else {
      inviteDownload.href = latest.downloadUrl;
      inviteDownload.textContent = 'Tải GNote Android v' + latest.version;
    }
    inviteDownload.hidden = false;
  }

  for (const version of previous) {
    const details = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = 'GNote ' + version.version + ' · ' + version.releaseDate;
    const list = document.createElement('ul');
    list.className = 'notes-list';
    appendNotes(list, version.releaseNotes);
    const link = document.createElement('a');
    link.href = version.downloadUrl;
    link.textContent = 'Tải APK ' + version.version;
    details.append(heading, list, link);
    get('releases').append(details);
  }
  get('versions').hidden = !previous.length;
}

loadVersions().catch(() => {
  get('latest-title').textContent = 'Không tải được danh sách phiên bản. Hãy tải lại trang.';
});
