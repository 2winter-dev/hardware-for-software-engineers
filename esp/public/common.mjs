export const $ = (id) => document.getElementById(id)
export const icon = (name) => `<svg aria-hidden="true"><use href="icons.svg#i-${name}"/></svg>`
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)))
function theme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  $('theme').innerHTML = icon(dark ? 'sun' : 'moon')
  $('theme').setAttribute('aria-pressed', dark)
}
theme(matchMedia('(prefers-color-scheme: dark)').matches)
try {
  if (localStorage.espTheme) theme(localStorage.espTheme === 'dark')
} catch {}
$('theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  theme(dark)
  try {
    localStorage.espTheme = dark ? 'dark' : 'light'
  } catch {}
}
