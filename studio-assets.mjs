// index.html is only the home/legacy redirect; data.csv remains a public import source for the Sales Data Editor.
export const publicFiles=Object.freeze([
 'index.html','favicon-adaptive.svg','site-shell.css','data.csv','studio-ui.css','csv-utils.js','iso-sales-week.js','sales-chart-layout.js','studio-copy.js','studio-copy.json','image-fonts.js',
 // The Sales Data Editor is public; publish the shared model master and tracked sales at root as explicitly requested.
 'sales-increment.html','sales-increment.js','sales-data-editor.html','weibo-sales-parser.js','weibo-market-parser.js','model-master.csv','sales-long.csv','sales-long-data.js',
 // Keep public market data and shared assets; Popular Models and Ranking Research also needs its local /studio/ copies.
 'market-share.csv','market-share-data.js',
 'poster-themes.js','poster-watermark.js','poster-export.js','brand-utils.js','sales-series.js'
]);
export const studioFiles=Object.freeze([
 'market-share.csv','market-share-data.js','csv-utils.js','sales-long-data.js',
 'sales-estimator.html','sales-estimates.csv','model-master.csv','model-master.js','sales-long.csv','sales-tracking.js','sales-fusion.js','product-research.js','research/registry.js','research/topics/lifecycle-health.js','research/shared/market-model.js','research/snapshot.js','research/topics/market-coverage.js','research/topics/market-competition.js','research/shared/product-aggregation.js','research/topics/price-band.js','research/topics/brand-position.js','research/topics/chip-platform.js','research/topics/generation-age.js','research/topics/multidimensional.js','research/shared/generation-pairing.js','research/shared/group-summary.js','research/topics/generation-replacement.js','research/topics/product-structure.js','research/topics/tier-comparison.js','research/topics/model-trend.js','research/topics/long-tail.js','research/topics/board-flow.js','research/topics/brand-concentration.js','research/filters.js','research/preferences.js','research/ui-common.js','research/controller.js','sales-estimate-archive.js','poster-themes.js','poster-watermark.js','poster-export.js','studio-ui.css','iso-sales-week.js','brand-utils.js',
 'sales-series.js','studio-preferences.js','studio-copy.js','studio-copy.json','sales-chart-layout.js','poster-typography.js','charts/poster-layout.js','charts/poster-chart-layout.js','research-charts.js','sales-poster.js','sales-estimator.js','sales-studio.js','studio-panel-layout.js'
]);
