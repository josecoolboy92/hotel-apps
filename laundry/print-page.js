/* print.html: shows the receipt passed after # and opens the print window. */
(function () {
  'use strict';
  const out = document.getElementById('out');
  try {
    const d = window.LXPrint.unpack(location.hash.slice(1)), r = window.LXPrint.build(d);
    const st = document.createElement('style'); st.textContent = r.css; document.head.appendChild(st);
    out.innerHTML = r.html; document.title = '#' + d.no;
    setTimeout(() => window.print(), 600);
  } catch (e) { out.className = 'err'; out.textContent = 'Nothing to print. Open this from the Laundry Manager app.'; }
  document.getElementById('go').onclick = () => window.print();
})();
