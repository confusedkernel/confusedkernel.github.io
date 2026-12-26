/* Sites data: every repo of site.USER with GitHub Pages enabled, newest push first.
   Cached in sessionStorage for 10 minutes to stay well under the API's
   unauthenticated rate limit. */
(function () {
  var SELF = (site.USER + ".github.io").toLowerCase();
  var CACHE_KEY = "pages-projects-v5";
  var CACHE_TTL = 10 * 60 * 1000;

  function readCache() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY));
      if (c && Date.now() - c.t < CACHE_TTL) return c.data;
    } catch (e) { }
    return null;
  }

  function writeCache(data) {
    try {sessionStorage.setItem(CACHE_KEY, JSON.stringify({t: Date.now(), data: data}));} catch (e) { }
  }

  async function fetchProjects() {
    var gh = {headers: {Accept: "application/vnd.github+json"}};
    var repos = [];
    for (var page = 1; ; page++) {
      var res = await fetch("https://api.github.com/users/" + site.USER + "/repos?per_page=100&page=" + page, gh);
      if (!res.ok) throw new Error("GitHub API returned " + res.status);
      var batch = await res.json();
      repos = repos.concat(batch);
      if (batch.length < 100) break;
    }
    return repos
      .filter(function (r) {return r.has_pages && !r.archived && r.name.toLowerCase() !== SELF;})
      .map(function (r) {
        return {
          name: r.name,
          description: r.description,
          url: r.homepage || ("https://" + site.USER + ".github.io/" + r.name + "/"),
          repo: r.html_url,
          language: r.language,
          pushed: r.pushed_at
        };
      })
      .sort(function (a, b) {return new Date(b.pushed) - new Date(a.pushed);});
  }

  /* Resolves to the list of projects. */
  site.loadProjects = function () {
    var cached = readCache();
    if (cached) return Promise.resolve(cached);
    return fetchProjects().then(function (projects) {
      writeCache(projects);
      return projects;
    });
  };
})();
