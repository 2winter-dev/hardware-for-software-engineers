// Only HTTP requests for the book use this route. HTTPS is served directly by static assets.
export default {
  fetch(request) {
    const url = new URL(request.url);
    const dest = new URL('https://bichonworks.2winter.com/');
    dest.pathname = url.pathname.replace(/^\/index\.html$/, '/')
      .replace(/^\/(ch\d+|part-[ivx]+|appendix-[a-z]|preface)(?:\.html|\/)$/, '/$1');
    dest.search = url.search;
    return Response.redirect(dest, 301);
  }
};
