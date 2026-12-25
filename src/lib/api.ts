export function apiFetch(url:string, options:RequestInit={}) {
  return fetch(url,{...options,credentials:'same-origin',cache:'no-store'})
}
