const emailsData = [
  {
    id: 1,
    tab: 'primary',
    sender: 'Internshala',
    subject: 'Top Graphic Design internships around you',
    snippet: 'Shaik, earn high stipend in your preferred field and location. Apply for free on Inte...',
    date: '8:32 PM',
    starred: false,
    hasCalendar: false,
    body: 'Hi Shaik,\n\nTop Graphic Design internships around you are now open for applications. Earn a high stipend in your preferred field and location. Apply for free on Internshala today!'
  },
  {
    id: 2,
    tab: 'primary',
    sender: 'LinkedIn',
    subject: 'FEZ, apply to Software Development Intern at Park Place Technologies and more',
    snippet: 'FEZ, apply to Software Development Intern a...',
    date: '4:00 AM',
    starred: false,
    hasCalendar: false,
    body: 'Hi FEZ,\n\nBased on your profile, we recommend applying to Software Development Intern at Park Place Technologies and similar roles.'
  },
  {
    id: 3,
    tab: 'primary',
    sender: 'Bhoomi Kamat',
    subject: 'Proximity Foundation : Discussion With Naseer - Volunteer (Unpaid)',
    snippet: 'Dear Naseer, Thank you for your interest in the Volunteer ...',
    date: 'Dec 14',
    starred: false,
    hasCalendar: false,
    body: 'Dear Naseer,\n\nThank you for your interest in the Volunteer (Unpaid) role at Proximity Foundation. We would love to schedule a brief discussion with you.'
  },
  {
    id: 4,
    tab: 'primary',
    sender: 'Bhoomi Kamat',
    subject: 'Invitation from an unknown sender: Proximity Foundation : Discussion With Naseer - Volunteer... @ Tue Dec 15, 2026 11am - 11:2...',
    snippet: '',
    date: 'Dec 14',
    starred: false,
    hasCalendar: true,
    body: 'You have been invited to: Proximity Foundation : Discussion With Naseer - Volunteer (Unpaid)\nWhen: Tue Dec 15, 2026 11am - 11:20am'
  },
  {
    id: 5,
    tab: 'primary',
    sender: 'Internshala',
    subject: 'UMS Associates is hiring Full Stack Development intern | Apply Now',
    snippet: 'Shaik, earn high stipend in your preferred field and location...',
    date: 'Dec 14',
    starred: false,
    hasCalendar: false,
    body: 'Hi Shaik,\n\nUMS Associates is hiring a Full Stack Development intern. Earn a high stipend in your preferred field and location.'
  },
  {
    id: 6,
    tab: 'primary',
    sender: 'Microsoft Careers',
    subject: 'Application Update: Post Doc Researcher, 200049580',
    snippet: 'Hi Shaik, Thank you for applying for the position of Post Doc Research...',
    date: 'Dec 14',
    starred: false,
    hasCalendar: false,
    body: 'Hi Shaik,\n\nThank you for applying for the position of Post Doc Researcher (200049580) at Microsoft. Our recruiting team is reviewing your application.'
  },
  {
    id: 7,
    tab: 'primary',
    sender: 'Internshala Jobs',
    subject: 'Update: SHAIK, Your access is waiting to be unlocked | Confirm your access today',
    snippet: 'Semester Side Quest Hey SHAIK, Why wait ...',
    date: 'Dec 14',
    starred: false,
    hasCalendar: false,
    body: 'Hey SHAIK,\n\nYour Semester Side Quest access is waiting to be unlocked. Confirm your access today to explore new opportunities.'
  },
  {
    id: 8,
    tab: 'primary',
    sender: 'Internshala',
    subject: '15+ new internships for Graphic Design profile',
    snippet: 'Shaik, earn high stipend in your preferred field and location. Apply for free on I...',
    date: 'Dec 13',
    starred: false,
    hasCalendar: false,
    body: 'Hi Shaik,\n\n15+ new internships for your Graphic Design profile were posted this week. Apply for free on Internshala.'
  },
  {
    id: 9,
    tab: 'primary',
    sender: 'LinkedIn',
    subject: "FEZ, apply now to 'Software Development Intern at Park Place Technologies'",
    snippet: 'Apply to your saved jobs.',
    date: 'Dec 12',
    starred: false,
    hasCalendar: false,
    body: 'Hi FEZ,\n\nDon’t miss out—apply to your saved job: Software Development Intern at Park Place Technologies.'
  },
  {
    id: 10,
    tab: 'primary',
    sender: 'Internshala',
    subject: 'Mariox Software is promoting Full Stack Development internship!',
    snippet: 'Shaik, earn high stipend in your preferred field and location. ...',
    date: 'Dec 12',
    starred: false,
    hasCalendar: false,
    body: 'Hi Shaik,\n\nMariox Software is promoting a Full Stack Development internship. Check out the details and apply today.'
  },
  {
    id: 11,
    tab: 'primary',
    sender: 'Google Play',
    subject: 'Upcoming changes to Google Play purchase verification',
    snippet: "Hello, In the coming weeks, we're making changes that will affect pu...",
    date: 'Dec 12',
    starred: false,
    hasCalendar: false,
    body: "Hello,\n\nIn the coming weeks, we're making changes that will affect purchase verification settings on Google Play."
  },
  {
    id: 12,
    tab: 'primary',
    sender: 'Internshala Chat',
    subject: 'Dekhega India is waiting for your reply',
    snippet: 'Dekhega India waiting for your reply Hi SHAIK, Dekhega India is waiting for your reply t...',
    date: 'Dec 12',
    starred: false,
    hasCalendar: false,
    body: 'Hi SHAIK,\n\nDekhega India is waiting for your reply regarding your recent internship application.'
  },
  {
    id: 13,
    tab: 'primary',
    sender: 'Internshala',
    subject: 'Top internships of the week matching your profile',
    snippet: 'Shaik, earn high stipend in your preferred field and location. Apply for free ...',
    date: 'Dec 11',
    starred: false,
    hasCalendar: false,
    body: 'Hi Shaik,\n\nHere are the top internships of the week matching your profile. Apply for free on Internshala.'
  }
];

let activeTab = 'primary';
let activeFolder = 'inbox';
let searchQuery = '';
const selectedIds = new Set();

const emailListEl = document.getElementById('emailList');
const emailDetailEl = document.getElementById('emailDetail');
const selectAllCheckbox = document.getElementById('selectAllCheckbox');
const searchInput = document.getElementById('searchInput');
const menuToggle = document.getElementById('menuToggle');
const leftSidebar = document.getElementById('leftSidebar');
const composeBtn = document.getElementById('composeBtn');
const composeModal = document.getElementById('composeModal');
const closeComposeBtn = document.getElementById('closeComposeBtn');
const sendEmailBtn = document.getElementById('sendEmailBtn');
const backToListBtn = document.getElementById('backToListBtn');

function getFilteredEmails() {
  return emailsData.filter((email) => {
    if (activeFolder === 'starred' && !email.starred) return false;
    if (activeFolder === 'inbox' && email.tab !== activeTab) return false;
    if (activeFolder !== 'inbox' && activeFolder !== 'starred') return false;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        email.sender.toLowerCase().includes(q) ||
        email.subject.toLowerCase().includes(q) ||
        email.snippet.toLowerCase().includes(q)
      );
    }
    return true;
  });
}

function renderEmails() {
  const filtered = getFilteredEmails();
  emailListEl.innerHTML = '';

  if (filtered.length === 0) {
    emailListEl.innerHTML = `<div class="empty-state">No conversations in ${activeFolder === 'inbox' ? activeTab : activeFolder}.</div>`;
    return;
  }

  filtered.forEach((email) => {
    const row = document.createElement('div');
    row.className = `email-row${selectedIds.has(email.id) ? ' selected' : ''}`;

    const snippetHtml = email.snippet
      ? `<span class="row-snippet"> - ${escapeHtml(email.snippet)}</span>`
      : '';

    const calendarHtml = email.hasCalendar
      ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="#444746" title="Calendar invitation">
           <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z"/>
         </svg>`
      : '';

    row.innerHTML = `
      <div class="row-controls">
        <input type="checkbox" class="custom-checkbox row-checkbox" ${selectedIds.has(email.id) ? 'checked' : ''} aria-label="Select email" />
        <button class="star-btn ${email.starred ? 'starred' : ''}" aria-label="Star email">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="${email.starred ? '#F4B400' : 'none'}" stroke="${email.starred ? '#F4B400' : '#9AA0A6'}" stroke-width="1.8">
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
          </svg>
        </button>
      </div>
      <div class="row-sender">${escapeHtml(email.sender)}</div>
      <div class="row-content">
        <span class="row-subject">${escapeHtml(email.subject)}</span>${snippetHtml}
      </div>
      <div class="row-meta">
        ${calendarHtml}
        <span class="row-date">${escapeHtml(email.date)}</span>
      </div>
    `;

    const checkbox = row.querySelector('.row-checkbox');
    checkbox.addEventListener('click', (e) => {
      e.stopPropagation();
      if (checkbox.checked) {
        selectedIds.add(email.id);
      } else {
        selectedIds.delete(email.id);
      }
      row.classList.toggle('selected', checkbox.checked);
    });

    const starBtn = row.querySelector('.star-btn');
    starBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      email.starred = !email.starred;
      renderEmails();
    });

    row.addEventListener('click', () => openEmail(email));
    emailListEl.appendChild(row);
  });
}

function openEmail(email) {
  document.getElementById('detailSubject').textContent = email.subject;
  document.getElementById('detailSender').textContent = email.sender;
  document.getElementById('detailAvatar').textContent = email.sender.charAt(0).toUpperCase();
  document.getElementById('detailDate').textContent = email.date;
  document.getElementById('detailBody').textContent = email.body;

  emailListEl.classList.add('hidden');
  document.getElementById('categoryTabs').style.display = 'none';
  emailDetailEl.classList.remove('hidden');
}

function closeEmailDetail() {
  emailDetailEl.classList.add('hidden');
  document.getElementById('categoryTabs').style.display = 'flex';
  emailListEl.classList.remove('hidden');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Tab switching
document.querySelectorAll('.tab-item').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab-item').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    activeTab = tab.dataset.tab;
    closeEmailDetail();
    renderEmails();
  });
});

// Sidebar folder switching
document.querySelectorAll('.nav-item').forEach((item) => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((i) => i.classList.remove('active'));
    item.classList.add('active');
    activeFolder = item.dataset.folder;
    closeEmailDetail();
    renderEmails();
  });
});

// Select all checkbox
selectAllCheckbox.addEventListener('change', () => {
  const filtered = getFilteredEmails();
  if (selectAllCheckbox.checked) {
    filtered.forEach((e) => selectedIds.add(e.id));
  } else {
    selectedIds.clear();
  }
  renderEmails();
});

// Search
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  closeEmailDetail();
  renderEmails();
});

// Sidebar collapse
menuToggle.addEventListener('click', () => {
  leftSidebar.classList.toggle('collapsed');
});

// Compose modal
composeBtn.addEventListener('click', () => {
  composeModal.classList.remove('hidden');
});

closeComposeBtn.addEventListener('click', () => {
  composeModal.classList.add('hidden');
});

sendEmailBtn.addEventListener('click', () => {
  const to = document.getElementById('composeTo').value.trim();
  const subject = document.getElementById('composeSubject').value.trim() || '(no subject)';
  const body = document.getElementById('composeBody').value.trim();

  if (to || body) {
    emailsData.unshift({
      id: Date.now(),
      tab: 'primary',
      sender: 'Me',
      subject,
      snippet: body.slice(0, 70),
      date: 'Just now',
      starred: false,
      hasCalendar: false,
      body: `To: ${to}\n\n${body}`
    });
  }

  document.getElementById('composeTo').value = '';
  document.getElementById('composeSubject').value = '';
  document.getElementById('composeBody').value = '';
  composeModal.classList.add('hidden');
  renderEmails();
});

backToListBtn.addEventListener('click', closeEmailDetail);

// Initial render
renderEmails();
