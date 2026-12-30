/* House rules for guests, in English and Amharic. Shared by the rules page, the lobby page and Reception.
   Written to follow Ethiopian law:
   - Civil Code, innkeepers' contracts (arts. 2653 to 2671): rooms run from mid-day to mid-day unless the guest is told otherwise (2654),
     a reserved room can cost one day (2660), the hotel may keep luggage until the stay is paid (2662), the hotel answers for guests'
     belongings (2663 to 2667), loss is reported at once (2668). A notice that the hotel "is not responsible" is void (2669), so it is never written here.
   - Food and Medicine Administration Proclamation 1112/2019: no smoking in indoor public places; alcohol and tobacco only from 21; no shisha.
   - Personal Data Protection Proclamation 1321/2024: say what is kept and why. */
(function () {
  'use strict';
  const p2 = n => String(n).padStart(2, '0');
  const en = m => { const h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + p2(m % 60) + (h < 12 ? ' AM' : ' PM'); };
  const eth = m => { const h = (Math.floor(m / 60) + 18) % 24; return (h % 12 || 12) + ':' + p2(m % 60); };
  const T = t => { t = t || {}; const n = (k, d) => Number.isInteger(t[k]) ? t[k] : d; const e = n('exit', 600); return { exit: e, noon: Math.max(e, n('noon', 720)), end: n('shortEnd', 900) }; };
  function list(times, am) {
    const t = T(times), late = t.noon > t.exit;
    return am ? [
      ['🪪', 'መታወቂያ', 'እያንዳንዱ እንግዳ ሲገባ የሚሰራ መታወቂያ ወይም ፓስፖርት ያሳያል። ጎብኚዎችም በእንግዳ መቀበያ መታወቂያ ያሳያሉ።'],
      ['🕙', 'የመውጫ ሰዓት', 'ክፍሉን በ' + eth(t.exit) + ' ሰዓት (' + en(t.exit) + ') ይልቀቁ። ' + (late ? 'እስከ ' + eth(t.noon) + ' ሰዓት (' + en(t.noon) + ') ያለ ተጨማሪ ክፍያ መቆየት ይችላሉ፤ ከዚያ በኋላ' : 'ከዚህ ሰዓት በኋላ') + ' ተጨማሪ ቀን ይከፈላል። የአጭር ቆይታ በ' + eth(t.end) + ' ሰዓት (' + en(t.end) + ') ያበቃል።'],
      ['💳', 'ክፍያ', 'ሲወጡ ሁሉም ሂሳብ መከፈል አለበት። ደረሰኝ ይጠይቁ። በሕግ መሠረት ሂሳቡ እስኪከፈል ሆቴሉ ሻንጣ ሊይዝ ይችላል።'],
      ['📅', 'ቦታ መሰረዝ', 'መምጣት ካልቻሉ ቀድመው ይንገሩን። ሳያሳውቁ ከቀሩና ክፍሉ ለሌላ ሰው ካልተከራየ የአንድ ቀን ዋጋ ሊጠየቁ ይችላሉ።'],
      ['🚭', 'ማጨስ ክልክል ነው', 'በክፍሎችም ሆነ በሕንፃው ውስጥ ሲጋራ፣ ቬፕ እና ሺሻ በሕግ የተከለከለ ነው።'],
      ['🔞', 'አልኮል', 'ከ21 ዓመት በታች ለሆነ ሰው አልኮል አይሸጥም።'],
      ['🔐', 'ውድ ዕቃዎች', 'ገንዘብ፣ ጌጣጌጥ እና ሰነዶችን በእንግዳ መቀበያ አስቀምጠው ማረጋገጫ ይውሰዱ። የጠፋ ወይም የተበላሸ ነገር ካለ ወዲያውኑ ይንገሩን።'],
      ['🤫', 'ጸጥታ', 'ከምሽቱ 4:00 እስከ ጠዋቱ 12:00 (10 PM - 6 AM) እባክዎ ድምፅ ይቀንሱ።'],
      ['🛋️', 'የክፍሉ ዕቃዎች', 'እባክዎ ክፍሉን እንደራስዎ ይጠብቁ። እርስዎ ወይም ጎብኚዎ ያበላሹትን ወይም የወሰዱትን ዕቃ በእንግዳ መቀበያ ባለው የዋጋ ዝርዝር ይከፍላሉ።'],
      ['🤝', 'መከባበር', 'ጠብ፣ ማስፈራራት፣ ትንኮሳ፣ ስርቆት፣ ሕገወጥ ዕፅ እና የጦር መሣሪያ አይፈቀድም። ይህን የሚጥስ ሰው እንዲወጣ ሊጠየቅ፣ ፖሊስ ሊጠራ እና ወደፊት ላይስተናገድ ይችላል።'],
      ['🧒', 'ልጆች', 'ከ18 ዓመት በታች የሆኑ ልጆች ከወላጅ ወይም ከኃላፊነት ያለው አዋቂ ጋር ያርፋሉ።'],
      ['🔥', 'የእሳት ደኅንነት', 'በክፍል ውስጥ ምግብ አያብስሉ፣ ከሰል ወይም እሳት አያቀጣጥሉ። በእሳት ጊዜ ደረጃውን እንጂ ሊፍት አይጠቀሙ።'],
      ['📷', 'የግል መረጃዎ', 'ስምዎን፣ ስልክዎን እና መታወቂያዎን የምንይዘው ለቆይታዎ እና ለደኅንነት ብቻ ነው፤ በሕግ ሲጠየቅ ለባለሥልጣናት ይሰጣል። ካሜራዎች በጋራ ቦታዎች ብቻ ናቸው፣ በክፍሎች ውስጥ ፈጽሞ የሉም። መረጃዎን ለማየት ወይም ለማስተካከል ይጠይቁን።'],
      ['🏨', 'የእኛ ግዴታ', 'ንጹሕና ደኅንነቱ የተጠበቀ ክፍል እንሰጥዎታለን፣ ሻንጣዎን እንጠብቃለን፣ እርዳታ ሲፈልጉ በማንኛውም ሰዓት እንገኛለን።']
    ] : [
      ['🪪', 'ID card', 'Every guest shows a valid ID card or passport at check-in. Visitors also show ID at reception.'],
      ['🕙', 'Check-out time', 'Please leave the room by ' + en(t.exit) + ' (' + eth(t.exit) + ' Ethiopian time). ' + (late ? 'You may stay until ' + en(t.noon) + ' (' + eth(t.noon) + ') at no extra cost. After that' : 'After this time') + ', one more day is charged. Short stays end at ' + en(t.end) + ' (' + eth(t.end) + ').'],
      ['💳', 'Payment', 'Everything is paid before you leave. Ask for your receipt. By law, the hotel may keep luggage until the bill is paid.'],
      ['📅', 'If you cannot come', 'Tell us early. If you do not, and the room stays empty, you may be asked to pay for one day.'],
      ['🚭', 'No smoking', 'Smoking, vaping and shisha are not allowed in the rooms or anywhere inside. This is the law.'],
      ['🔞', 'Alcohol', 'No alcohol is sold to anyone under 21.'],
      ['🔐', 'Valuables', 'Leave money, jewellery and documents with reception and take a slip. Tell us at once if anything is missing or damaged.'],
      ['🤫', 'Quiet hours', 'Please keep the noise down from 10 PM to 6 AM (4:00 at night to 12:00 in the morning, Ethiopian time).'],
      ['🛋️', 'Things in the room', 'Please treat the room as your own. What you or your visitors break or take is paid for at the prices on the list at reception.'],
      ['🤝', 'Respect', 'No fighting, threats, harassment, theft, illegal drugs or weapons. Anyone who does this may be asked to leave, the police may be called, and we may refuse a later stay.'],
      ['🧒', 'Children', 'Anyone under 18 stays with a parent or a responsible adult.'],
      ['🔥', 'Fire safety', 'No cooking, charcoal or open fire in the rooms. In a fire, use the stairs, not the lift.'],
      ['📷', 'Your information', 'We keep your name, phone and ID only for your stay and for safety, and give them to the authorities only when the law requires it. Cameras are in shared areas only, never in rooms. Ask us to see or correct what we keep.'],
      ['🏨', 'What we owe you', 'A clean and safe room, care for your luggage, and help at any hour.']
    ];
  }
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function html(d, am) {
    const x = (d && d.rules) || {}, own = String((am ? x.am || x.en : x.en || x.am) || '').split('\n').map(s => s.trim()).filter(Boolean);
    return '<div data-notr class="hrules">' + list(d && d.times, am).map(r => '<div class="hr"><i aria-hidden="true">' + r[0] + '</i><div><b>' + r[1] + '</b><p>' + E(r[2]) + '</p></div></div>').join('') +
      (own.length ? '<div class="hr"><i aria-hidden="true">📌</i><div><b>' + (am ? 'የዚህ ሆቴል ተጨማሪ ደንቦች' : 'More rules of this hotel') + '</b>' + own.map(o => '<p>' + E(o) + '</p>').join('') + '</div></div>' : '') +
      '<div class="hr"><i aria-hidden="true">🚨</i><div><b>' + (am ? 'በአደጋ ጊዜ' : 'In an emergency') + '</b><p><a href="tel:911">911</a> · ' + (am ? 'ፖሊስ' : 'Police') + ' <a href="tel:991">991</a> · ' + (am ? 'አምቡላንስ' : 'Ambulance') + ' <a href="tel:907">907</a> · ' + (am ? 'እሳት' : 'Fire') + ' <a href="tel:939">939</a>' + (d && d.phone ? ' · ' + (am ? 'እንግዳ መቀበያ' : 'Reception') + ' <a href="tel:' + E(String(d.phone).replace(/[^\d+]/g, '')) + '">' + E(d.phone) + '</a>' : '') + '</p></div></div></div>';
  }
  /* the short message that goes to a guest */
  function message(name, times, url, room) { const t = T(times); return (name ? name + ', ' : '') + 'እንኳን ደህና መጡ! Welcome!' + (room ? ' ክፍል / Room ' + room + '.' : '') + '\nመውጫ / Check-out: ' + eth(t.exit) + ' (' + en(t.exit) + ').\nየሆቴሉ ደንቦች / House rules: ' + url; }
  const css = document.createElement('style'); css.textContent = '.hrules .hr{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.hrules .hr:last-child{border-bottom:0}.hrules i{font-style:normal;font-size:24px;line-height:1.2;flex:none;width:32px;text-align:center}.hrules p{margin:3px 0 0}.hrules a{color:inherit;font-weight:700}';
  document.head.appendChild(css);
  window.HRules = { list: list, html: html, message: message };
})();
