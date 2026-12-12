const sectionLinks = Array.from(document.querySelectorAll('.masthead nav a[href*="#"]'));
const sections = sectionLinks.map(link => document.querySelector(link.hash));
const header = document.querySelector('.masthead');
function updateNavigation() {
  const line = header.offsetHeight + 60;
  let current = null;
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= line) current = section;
  }
  if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = sections.at(-1);
  sectionLinks.forEach((link, index) => {
    if (sections[index] === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  const range = document.documentElement.scrollHeight - innerHeight;
  header.style.setProperty('--progress', range > 0 ? Math.min(1, scrollY / range) : 0);
}
addEventListener('scroll', updateNavigation, {passive:true});
addEventListener('resize', updateNavigation);
addEventListener('load', updateNavigation);
updateNavigation();

const languageLink = document.querySelector('.lang-btn')
function syncLanguageLink() {
  languageLink.hash = location.hash
}
addEventListener('hashchange', syncLanguageLink)
syncLanguageLink()
