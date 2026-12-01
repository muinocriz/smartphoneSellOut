(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function create(archive) {
    let intentVersion = 0;
    return Object.freeze({
      get ready() { return archive.loaded && !archive.masterLoading; },
      advanceIntent() { return ++intentVersion; },
      isCurrent(revision) { return revision === intentVersion && this.ready; }
    });
  }

  namespace.researchContext = Object.freeze({ create });
})(window);
