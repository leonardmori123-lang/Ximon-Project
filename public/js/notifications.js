const list = document.getElementById('list');
const empty = document.getElementById('empty');
const errorBox = document.getElementById('error');
const markAll = document.getElementById('mark-all');

async function openNotification(n) {
  try {
    if (!n.IsRead) await api(`/api/notifications/${n.NotificationId}/read`, { method: 'POST' });
  } catch { /* still go to the page */ }
  if (n.LinkUrl) {
    location.href = n.LinkUrl;
  } else {
    await load();
    refreshBell();
  }
}

function row(n) {
  // An unread notification is highlighted and its text is bold.
  let boxClass = 'screen-item note-unread';
  let textClass = 'fw-semibold';
  if (n.IsRead) {
    boxClass = 'screen-item';
    textClass = '';
  }

  function whenClicked(event) {
    event.preventDefault();
    openNotification(n);
  }

  return h('a', { class: boxClass, href: n.LinkUrl || '#', onclick: whenClicked },
    h('span', { class: textClass }, n.Message),
    h('span', { class: 'note text-nowrap' }, n.CreatedAt));
}

async function load() {
  showError(errorBox, '');
  try {
    const data = await api('/api/notifications');
    list.replaceChildren(); // empty the list, then add one row for each notification
    for (const n of data.items) {
      list.append(row(n));
    }
    list.hidden = data.items.length === 0;
    empty.hidden = data.items.length > 0;
    markAll.disabled = data.unread === 0;
  } catch (err) {
    showError(errorBox, err.message);
  }
}

markAll.addEventListener('click', async () => {
  await api('/api/notifications/read-all', { method: 'POST' });
  await load();
  refreshBell();
});

async function start() {
  await startPage();
  await load();
}

start();
