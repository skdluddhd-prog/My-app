export function mount(container, ctx) {
  const savedNote = ctx.storage.get('quick_note') || '';

  container.innerHTML = `
    <div style="background:#1e293b; border:1px solid #334155; border-radius:12px; padding:16px;">
      <h2 style="margin-top:0; color:#38bdf8;">স্বাগতম! আপনার মডুলার ইঞ্জিন চালু হয়েছে</h2>
      <p style="color:#cbd5e1; font-size:14px;">
        এটি আপনার <b>main</b> ব্রাঞ্চ থেকে সরাসরি লোড হয়েছে। মোট যুক্ত ফিচার: <b>${ctx.registry.length}</b> টি।
      </p>
      <label style="display:block; margin-top:14px; font-size:13px; color:#94a3b8;">দ্রুত নোট (কোড আপগ্রেড হলেও এটি সেভ থাকবে):</label>
      <textarea id="noteBox" rows="4" style="width:100%; margin-top:6px; padding:10px; border-radius:8px; background:#0f172a; color:#f8fafc; border:1px solid #475569; font-size:14px;">${savedNote}</textarea>
      <div style="margin-top:10px; display:flex; align-items:center; gap:10px;">
        <button id="saveNoteBtn" style="background:#16a34a; color:#fff; border:none; padding:9px 16px; border-radius:8px; font-weight:600; cursor:pointer;">নোট সেভ করুন</button>
        <span id="statusMsg" style="font-size:13px; color:#4ade80;"></span>
      </div>
    </div>
  `;

  container.querySelector('#saveNoteBtn').onclick = () => {
    const val = container.querySelector('#noteBox').value;
    ctx.storage.set('quick_note', val);
    container.querySelector('#statusMsg').textContent = 'সেভ হয়েছে!';
    setTimeout(() => {
      const el = container.querySelector('#statusMsg');
      if (el) el.textContent = '';
    }, 2000);
  };
}
