const toggle=document.querySelector('.menu'),nav=document.querySelector('nav');function close(){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation')}toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation')});nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();toggle.focus()}});document.addEventListener('click',e=>{if(!e.target.closest('header'))close()});

const inquiry=document.querySelector('#reservation-inquiry');
if(inquiry){
 const arrival=inquiry.elements.arrival,departure=inquiry.elements.departure;
 const recipient=document.querySelector('#inquiry-recipient');
 const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 arrival.min=today;departure.min=today;
 function dates(){departure.min=arrival.value||today;departure.setCustomValidity(departure.value&&arrival.value&&departure.value<arrival.value?'Departure must be on or after arrival.':'');}
 arrival.addEventListener('input',dates);departure.addEventListener('input',dates);
 let directSubmit = false;
 {
  const button = inquiry.querySelector('button[type="submit"]');
  const status = document.querySelector('#inquiry-status');
  fetch('/api/reservation-inquiry', { cache: 'no-store' })
   .then(response => response.ok ? response.json() : null)
   .then(configuration => {
    if (!configuration?.enabled) return;
    directSubmit = true;
    button.textContent = 'Send reservation inquiry';
    inquiry.querySelector('.inquiry-note').textContent = 'We’ll reply to the email address you provide.';
    document.querySelector('.inquiry-intro p:nth-of-type(2)').textContent =
     'Send your inquiry to our reservations team using this form. Our team will confirm dates and availability.';
   })
   .catch(() => { /* The email draft remains available. */ });
  let submissionId;
  let previousValues;

  inquiry.addEventListener('submit', async event => {
   if (!directSubmit) return;
   event.preventDefault();
   dates();
   if (button.disabled || !inquiry.reportValidity()) return;

   const values = Object.fromEntries(new FormData(inquiry));
   const serialized = JSON.stringify(values);
   if (serialized !== previousValues) {
    submissionId = crypto.randomUUID();
    previousValues = serialized;
   }
   const fields = inquiry.querySelectorAll('input, textarea:not([readonly])');
   fields.forEach(field => { field.readOnly = true; });
   button.disabled = true;
   status.textContent = 'Sending your inquiry…';
   try {
    const response = await fetch('/api/reservation-inquiry', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ ...values, submissionId }),
    });
    if (!response.ok || !(await response.json()).sent) throw new Error('Send failed');
    inquiry.reset();
    dates();
    previousValues = undefined;
    status.textContent = 'Your inquiry was sent. Our reservations team will be in touch.';
   } catch {
    status.textContent = 'We couldn’t confirm your inquiry was sent. Please try again or call 845-758-8764.';
   } finally {
    fields.forEach(field => { field.readOnly = false; });
    button.disabled = false;
    status.focus();
   }
  });
 }
 inquiry.addEventListener('submit',e=>{if(directSubmit)return;e.preventDefault();dates();if(!inquiry.reportValidity())return;
 const v=Object.fromEntries(new FormData(inquiry));
 const body=['Reservation inquiry','', 'Full name: '+v.firstName.trim()+' '+v.lastName.trim(),'Email: '+v.email.trim(),'Phone: '+v.phone.trim(),'Arrival: '+v.arrival,'Departure: '+v.departure,'Group size: '+v.groupSize,'','About our group:',v.message.trim()].join('\n');
 document.querySelector('#inquiry-preview').value=body;
 document.querySelector('#inquiry-fallback').hidden=false;
 const status=document.querySelector('#inquiry-status');status.textContent='Your email draft is ready. Review and send it in your email app. Your inquiry has not been sent yet.';status.focus();
 window.location.href=recipient.href+'?subject='+encodeURIComponent('Group reservation inquiry')+'&body='+encodeURIComponent(body);
 });
 document.querySelector('#copy-inquiry').addEventListener('click',async()=>{const preview=document.querySelector('#inquiry-preview');try{await navigator.clipboard.writeText(preview.value);document.querySelector('#inquiry-status').textContent='Inquiry copied. Paste it into an email to '+recipient.textContent+' and send.';}catch{preview.focus();preview.select();document.querySelector('#inquiry-status').textContent='Select and copy the prepared inquiry below, then paste it into your email.';}});
}

const announcementSlides = document.querySelector('.announcement-slides');
if (announcementSlides) {
  const controls = announcementSlides.nextElementSibling;
  const status = controls.querySelector('[role="status"]');
  const slides = [...announcementSlides.children];
  const slideCount = slides.length;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function visibleSlide() {
    const index = Math.round(announcementSlides.scrollLeft / announcementSlides.clientWidth);
    return Math.max(0, Math.min(index, slideCount - 1));
  }

  function updateAnnouncement() {
    const active = visibleSlide();
    slides.forEach((slide, index) => {
      slide.toggleAttribute('inert', index !== active);
    });
    const label = (active + 1) + ' of ' + slideCount;
    if (status.textContent !== label) status.textContent = label;
  }

  function moveAnnouncement(step) {
    const next = (visibleSlide() + step + slideCount) % slideCount;
    announcementSlides.scrollTo({
      left: next * announcementSlides.clientWidth,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  controls.hidden = false;
  updateAnnouncement();
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-announcement-step]');
    if (button) moveAnnouncement(Number(button.dataset.announcementStep));
  });
  announcementSlides.addEventListener('keydown', event => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    moveAnnouncement(step);
  });
  announcementSlides.addEventListener('scroll', updateAnnouncement, { passive: true });
}
