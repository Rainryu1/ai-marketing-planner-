(() => {
  "use strict";
  const form = document.getElementById("planner-form");
  const error = document.getElementById("form-error");
  const results = document.getElementById("results");
  const empty = document.getElementById("empty-state");
  const STORAGE_KEY = "abw-marketing-planner-v1";
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pick = (items, seed) => items[Math.abs(seed) % items.length];
  const hash = (text) => Array.from(text).reduce((n,c) => ((n * 31) + c.charCodeAt(0)) | 0, 7);
  const getInput = () => Object.fromEntries(new FormData(form).entries());
  function buildPlan(data) {
    const seed = hash([data.product,data.audience,data.objective,data.channel].join("|"));
    const brand = data.business.trim() || "your business";
    const product = data.product.trim();
    const audience = data.audience.trim();
    const goalMap = {"Increase awareness":"Help more of the right people discover the offer through useful, shareable content.","Get more engagement":"Start relevant conversations with questions, relatable stories, and interactive posts.","Generate leads":"Build trust first, then invite interested people to request details or join your contact list.","Drive sales":"Connect the product's strongest benefit to a clear offer, proof, and a simple next step.","Launch a product":"Build anticipation, explain the value, reveal the offer, and follow up with answers to common questions."};
    const pillars = [["Educate","Explain a problem your audience faces and offer one practical tip."],["Demonstrate","Show the product, service, or process in a realistic use case."],["Build trust","Share a customer question, behind-the-scenes detail, or honest proof point."],["Invite action","Make the next step clear with a relevant call to action."]];
    const formats = ["Short video or Reel","Carousel / step-by-step post","Story with a poll or question","Before-and-after or demonstration","FAQ post"];
    const hooks = ["Struggling with a common problem? Start here.","Three things to know before you choose.","A closer look at how this works in real life.","One small change that can make the process easier.","A question we often hear — answered simply."];
    const duration = Number(data.duration) || 7;
    const count = duration === 7 ? 4 : duration === 14 ? 6 : 8;
    const ideas = Array.from({length:count},(_,i) => ({pillar:pillars[i%pillars.length][0],format:formats[(i+seed)%formats.length],hook:hooks[(i+Math.abs(seed>>2))%hooks.length],detail:pillars[i%pillars.length][1]}));
    const cadence = duration === 7 ? "Publish 3–4 strong pieces across the week, with light Stories between posts." : duration === 14 ? "Publish 3 pieces per week and use Stories for reminders and conversations." : "Aim for 3 useful feed posts per week, supported by Stories and one weekly review.";
    const captions = [`${pick(hooks,seed)} If you're ${audience.toLowerCase()}, ${product.charAt(0).toLowerCase()+product.slice(1)} may be worth exploring. Save this for later or send us your questions.\n\n#${tag(brand)} #${tag(data.segment)}`,`Here's a closer look at ${product.toLowerCase()}. Our focus is helping ${audience.toLowerCase()} make a more informed choice. What would you like to know?\n\nMessage us to learn more.`];
    const calendar = ideas.map((idea,i) => ({day:Math.min(duration,Math.max(1,Math.round((i+1)*duration/(count+1)))),...idea}));
    return {brand,segment:data.segment,objective:data.objective,channel:data.channel,duration,tone:data.tone,product,audience,strategy:goalMap[data.objective],pillars,cadence,ideas,calendar,captions,createdAt:new Date().toISOString()};
  }
  function tag(value){return value.toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,24)||"business";}
  function render(plan) {
    empty.hidden = true; results.hidden = false;
    const safe = escapeHtml;
    results.innerHTML = `<div class="result-toolbar"><button class="small-button" id="copy-all" type="button">Copy full plan</button><button class="small-button" id="save-plan" type="button">Save draft</button><button class="small-button" id="reset-plan" type="button">New plan</button><span class="saved-note" id="save-status" role="status"></span></div><div class="result-section"><h3>01 / CAMPAIGN DIRECTION</h3><p><strong>${safe(plan.brand)}</strong> · ${safe(plan.segment)} · ${safe(plan.channel)}</p><p><strong>Goal:</strong> ${safe(plan.objective)}</p><p>${safe(plan.strategy)}</p><p><strong>Audience:</strong> ${safe(plan.audience)}</p><p><strong>Core message:</strong> Show how ${safe(plan.product)} can help ${safe(plan.audience.toLowerCase())}, using clear examples and a consistent ${safe(plan.tone.toLowerCase())} voice.</p></div><div class="result-section"><h3>02 / CONTENT PILLARS</h3><ul>${plan.pillars.map(p=>`<li><strong>${safe(p[0])}:</strong> ${safe(p[1])}</li>`).join("")}</ul><p>${safe(plan.cadence)}</p></div><div class="result-section"><h3>03 / CONTENT CALENDAR</h3>${plan.calendar.map(item=>`<div class="calendar-item"><strong>DAY ${item.day} · ${safe(item.pillar.toUpperCase())}</strong><p>${safe(item.format)} — ${safe(item.hook)} ${safe(item.detail)}</p></div>`).join("")}</div><div class="result-section"><h3>04 / CAPTION STARTERS</h3>${plan.captions.map((caption,i)=>`<div class="caption-card"><p>${safe(caption)}</p><button class="small-button copy-caption" data-index="${i}" type="button">Copy caption</button></div>`).join("")}</div><p class="form-note">Draft generated from built-in rules · ${new Date(plan.createdAt).toLocaleString()}</p>`;
    $("copy-all").addEventListener("click",()=>copyText(toPlainText(plan),"Full plan copied."));
    $("save-plan").addEventListener("click",()=>save(plan));
    $("reset-plan").addEventListener("click",reset);
    results.querySelectorAll(".copy-caption").forEach(button=>button.addEventListener("click",()=>copyText(plan.captions[Number(button.dataset.index)],"Caption copied.")));
  }
  function toPlainText(p){return [p.brand+" — Marketing Plan","Goal: "+p.objective,p.strategy,"Audience: "+p.audience,"Product: "+p.product,"\nContent pillars:",...p.pillars.map(x=>x[0]+": "+x[1]),"\nCalendar:",...p.calendar.map(x=>"Day "+x.day+" — "+x.pillar+": "+x.format+". "+x.hook),"\nCaptions:",...p.captions].join("\n");}
  async function copyText(text,message){try{await navigator.clipboard.writeText(text);status(message);}catch(_){const area=document.createElement("textarea");area.value=text;document.body.append(area);area.select();try{document.execCommand("copy");status(message);}catch(e){status("Copy unavailable in this browser.");}area.remove();}}
  function status(message){const node=$("save-status");if(node)node.textContent=message;}
  function save(plan){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(plan));status("Saved on this device.");}catch(_){status("Could not save in this browser.");}}
  function reset(){if(!confirm("Start a new plan? The current draft will remain saved if you saved it."))return;form.reset();results.hidden=true;results.innerHTML="";empty.hidden=false;error.hidden=true;window.scrollTo({top:0,behavior:"smooth"});}
  form.addEventListener("submit",(event)=>{event.preventDefault();error.hidden=true;if(!form.reportValidity())return;const data=getInput();if(!data.product.trim()||!data.audience.trim()){error.textContent="Please complete the product and audience details.";error.hidden=false;return;}const plan=buildPlan(data);render(plan);results.scrollIntoView({behavior:"smooth",block:"start"});});
  try{const saved=localStorage.getItem(STORAGE_KEY);if(saved){const plan=JSON.parse(saved);if(plan&&Array.isArray(plan.calendar)&&Array.isArray(plan.captions)){render(plan);status("Restored saved draft.");}}}catch(_){/* Storage may be disabled by browser privacy settings. The planner remains usable without it. */}
})();