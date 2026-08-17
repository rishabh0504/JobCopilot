function parseMd(text: string): string {
  const lines = text.split('\n');
  const htmlLines: string[] = [];
  let inList = false;
  let isFirstP = true;

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith('# ')) {
      if (inList) { htmlLines.push('</ul>'); inList = false; }
      htmlLines.push(`<h1>${formatInline(trimmed.slice(2))}</h1>`);
      isFirstP = true;
    } else if (trimmed.startsWith('## ')) {
      if (inList) { htmlLines.push('</ul>'); inList = false; }
      htmlLines.push(`<h2>${formatInline(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith('### ')) {
      if (inList) { htmlLines.push('</ul>'); inList = false; }
      htmlLines.push(`<h3>${formatInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inList) { htmlLines.push('<ul>'); inList = true; }
      htmlLines.push(`<li>${formatInline(trimmed.slice(2))}</li>`);
    } else if (trimmed === '---' || trimmed === '***') {
      if (inList) { htmlLines.push('</ul>'); inList = false; }
      htmlLines.push('<hr/>');
    } else if (trimmed.length > 0) {
      if (inList) { htmlLines.push('</ul>'); inList = false; }
      const isHeaderContact = isFirstP && (trimmed.includes('@') || trimmed.includes('•') || trimmed.includes('|'));
      if (isHeaderContact) {
        htmlLines.push(`<p class="contact-line">${formatInline(trimmed)}</p>`);
        isFirstP = false;
      } else {
        htmlLines.push(`<p>${formatInline(trimmed)}</p>`);
      }
    } else {
      if (inList) { htmlLines.push('</ul>'); inList = false; }
    }
  }
  if (inList) htmlLines.push('</ul>');

  return htmlLines.join('\n');
}

function formatInline(str: string): string {
  return str
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

async function initPrint() {
  const container = document.getElementById('resume-container');
  if (!container) return;

  const urlParams = new URLSearchParams(window.location.search);
  const resumeKey = urlParams.get('key');

  if (!resumeKey) {
    container.innerHTML = '<p style="color:red">No resume specified.</p>';
    return;
  }

  const result = await chrome.storage.local.get(resumeKey);
  const data = result[resumeKey];

  if (!data?.markdown) {
    container.innerHTML = '<p style="color:red">Resume content not found in storage.</p>';
    return;
  }

  if (data.fileName) {
    document.title = data.fileName.replace(/\.pdf$/i, '');
  }

  container.innerHTML = parseMd(data.markdown);

  setTimeout(() => {
    window.print();
  }, 300);
}

initPrint();
