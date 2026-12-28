// index.html is the home and legacy redirect.
export const incrementScripts = Object.freeze([
  'js/increment/core.js',
  'js/increment/series.js',
  'js/increment/lists.js',
  'js/increment/collections.js',
  'js/increment/chart.js',
  'js/increment/export.js',
  'js/increment/live-photo.js',
  'js/increment/video.js',
  'js/increment/editor.js',
  'js/sales-increment.js'
]);
export const publicFiles=Object.freeze([
 'index.html','favicon-adaptive.svg','site-shell.css','studio-ui.css','js/csv-utils.js','js/iso-sales-week.js','js/sales-chart-layout.js','js/studio-copy.js','studio-copy.json','js/image-fonts.js',
 // The Sales Data Editor is public; publish the shared model master and tracked sales at root as explicitly requested.
 'js/png-runtime.js','sales-increment.html','js/sales-increment.js','sales-data-editor.html','js/weibo-sales-parser.js','js/weibo-market-parser.js','model-master.csv','sales-long.csv','js/sales-long-data.js','studio/zip-archive.js',
 // Keep public market data and shared assets; Popular Models and Ranking Research also needs its local /studio/ copies.
 'market-share.csv','js/market-share-data.js',
 'js/poster-themes.js','js/poster-watermark.js','js/poster-export.js','js/brand-utils.js','js/sales-series.js',
 'docs/arch-map.html','docs/deps-graph.json'
]);
export const studioFiles=Object.freeze([
 'market-share.csv','js/market-share-data.js','js/csv-utils.js','js/sales-long-data.js',
 'sales-estimator.html','js/ranking-scan.js','js/png-runtime.js','sales-estimates.csv','model-master.csv','js/model-master.js','sales-long.csv','js/sales-tracking.js','js/sales-fusion.js','research/shared/lifecycle-model.js','js/product-research.js','research/registry.js','research/topics/lifecycle-health.js','research/shared/market-model.js','research/snapshot.js','research/topics/market-coverage.js','research/topics/market-competition.js','research/shared/product-aggregation.js','research/topics/price-band.js','research/topics/brand-position.js','research/topics/chip-platform.js','research/topics/generation-age.js','research/topics/multidimensional.js','research/shared/generation-pairing.js','research/shared/group-summary.js','research/topics/generation-replacement.js','research/topics/product-structure.js','research/topics/tier-comparison.js','research/topics/model-trend.js','research/topics/long-tail.js','research/topics/board-flow.js','research/topics/brand-concentration.js','research/filters.js','research/preferences.js','research/ui-common.js','research/context.js','research/controller/panels.js','research/controller/fusion.js','research/controller/groups.js','research/controller/market.js','research/controller/publication.js','research/controller.js','js/sales-estimate-archive.js','js/poster-themes.js','js/poster-watermark.js','js/poster-export.js','studio-ui.css','js/iso-sales-week.js','js/brand-utils.js',
 'js/sales-series.js','js/studio-preferences.js','js/studio-copy.js','studio-copy.json','js/sales-chart-layout.js','js/poster-typography.js','charts/poster-layout.js','charts/poster-chart-layout.js','charts/research-chart-core.js','charts/research-chart-lines.js','charts/research-chart-composition.js','charts/research-chart-market.js','charts/research-chart-lifecycle.js','charts/research-chart-heatmap.js','charts/research-chart-board-flow.js','js/research-charts.js','charts/poster-frame.js','charts/ranking-poster.js','charts/research-poster.js','charts/poster-png-export.js','js/sales-poster.js','js/sales-estimator.js','studio/studio-poster-copy.js','studio/studio-weibo.js','studio/studio-publication.js','studio/studio-export.js','studio/zip-archive.js','studio/studio-publication-preferences.js','js/sales-studio.js','js/studio-panel-layout.js'
]);
