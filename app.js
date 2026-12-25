const get = id => document.getElementById(id);
function showInvite() {
  const code = new URLSearchParams(location.hash.slice(1)).get('invite') || '';
  get('invite').hidden = !/^(?:[A-F0-9]{32}|[A-Z0-9]{6})$/.test(code);
  if (!get('invite').hidden) get('open').href = 'gnote://invite/' + code;
}
showInvite();
addEventListener('hashchange', showInvite);

const catalog = new URL('versions.json', location.href);
let toastTimer;
get('copy-manifest-btn').addEventListener('click', async () => {
  const input = get('manual-copy');
  const toast = get('toast');
  try {
    await navigator.clipboard.writeText(catalog.href);
    input.hidden = true;
    toast.textContent = 'Đã sao chép liên kết OTA.';
  } catch {
    input.value = catalog.href;
    input.hidden = false;
    input.select();
    toast.textContent = 'Hãy sao chép liên kết đã chọn.';
  }
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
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
