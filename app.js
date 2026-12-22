const get = id => document.getElementById(id);
function showInvite() {
  const code = new URLSearchParams(location.hash.slice(1)).get('invite') || '';
  get('invite').hidden = !/^(?:[A-F0-9]{32}|[A-Z0-9]{6})$/.test(code);
  if (!get('invite').hidden) get('open').href = 'gnote://invite/' + code;
}
showInvite();
addEventListener('hashchange', showInvite);

async function loadVersions() {
  const response = await fetch('versions.json', {cache:'no-store'});
  if (!response.ok) throw new Error();
  const versions = (await response.json()).sort((a,b) => b.buildNumber - a.buildNumber);
  if (!versions.length) {
    get('status').textContent = 'Chưa có bản APK công khai.';
    get('releases').textContent = 'Bản đầu tiên sẽ xuất hiện tại đây khi được phát hành.';
    return;
  }
  for (const version of versions) {
    if (!version.downloadUrl.startsWith('https://github.com/Hoangbui000/gnote-updates/releases/download/') ||
        !version.downloadUrl.endsWith('.apk')) throw new Error();
    const details = document.createElement('details');
    details.open = version === versions[0];
    const heading = document.createElement('summary');
    heading.textContent = 'GNote ' + version.version + ' · ' + version.releaseDate;
    const list = document.createElement('ul');
    for (const note of version.releaseNotes) {
      const item = document.createElement('li');
      item.textContent = note;
      list.append(item);
    }
    const link = document.createElement('a');
    link.href = version.downloadUrl;
    link.textContent = 'Tải APK ' + version.version;
    details.append(heading,list,link);
    get('releases').append(details);
  }
  const latest = versions[0];
  get('status').textContent = 'Phiên bản ' + latest.version + ' · ' + latest.releaseDate;
  get('download').href = latest.downloadUrl;
  get('download').hidden = false;
}
loadVersions().catch(() => {
  get('status').textContent = 'Không tải được danh sách phiên bản. Hãy tải lại trang.';
});
