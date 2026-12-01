(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function create(archive) {
    let viewRevision = 0;
    return Object.freeze({
      get ready() { return archive.loaded && !archive.masterLoading; },
      advance() { viewRevision++; },
      mark() { return viewRevision; },
      isCurrent(revision) { return revision === viewRevision && this.ready; }
    });
  }

  namespace.researchContext = Object.freeze({ create });
})(window);
