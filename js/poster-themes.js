/* Shared poster themes for the Popular Models and Ranking Research module.
 * Brand identification colors remain in the chart data.
 * Update palette values HERE, not in individual HTML files.
 */
(function (root) {
  'use strict';

  const RAW_PALETTES = {
        midnight_ice: {
          id: 'midnight_ice',
          name: '墨蓝冰川',
          isDark: true,
          bgTop: '#16253C',
          bgBottom: '#0B1321',
          cardBg: '#142034',
          cardBorder: '#3B4E68',
          textPrimary: '#F1F6FF',
          textSecondary: '#BECDE1',
          textMuted: '#9FB2CC',
          upColor: '#79CCFA',
          upBg: 'rgba(121, 204, 250, 0.14)',
          upRowHighlight: 'rgba(121, 204, 250, 0.11)',
          downColor: '#E6AB7D',
          downBg: 'rgba(230, 171, 125, 0.14)',
          downRowHighlight: 'rgba(230, 171, 125, 0.11)',
          flatColor: '#A1B3CD',
          flatBg: 'rgba(161, 179, 205, 0.12)',
          gridLine: '#2D4058',
          axisLine: '#7189A7',
          badgeBg: 'rgba(121, 204, 250, 0.09)',
          badgeBorder: 'rgba(121, 204, 250, 0.27)',
          badgeText: '#79CCFA'
        },
        editorial_paper: {
          id: 'editorial_paper',
          name: '编辑部米白',
          isDark: false,
          swatches: ['#f8f5ef', '#c83e37', '#2b5b84'],
          bgTop: '#f8f5ef',
          bgBottom: '#efeae0',
          cardBg: '#ffffff',
          cardBorder: '#e2dcd0',
          textPrimary: '#1c1917',
          textSecondary: '#57534e',
          textMuted: '#78716c',
          upColor: '#c83e37',
          upBg: 'rgba(200, 62, 55, 0.12)',
          upRowHighlight: 'rgba(200, 62, 55, 0.10)',
          downColor: '#2b5b84',
          downBg: 'rgba(43, 91, 132, 0.12)',
          downRowHighlight: 'rgba(43, 91, 132, 0.10)',
          flatColor: '#78716c',
          flatBg: 'rgba(120, 113, 108, 0.12)',
          gridLine: '#e7e2d8',
          axisLine: '#78716c',
          badgeBg: 'rgba(200, 62, 55, 0.08)',
          badgeBorder: 'rgba(200, 62, 55, 0.25)',
          badgeText: '#991b1b'
        },
        pure_white: {
          id: 'pure_white',
          name: '极简纯白',
          isDark: false,
          swatches: ['#ffffff', '#f43f5e', '#10b981'],
          bgTop: '#ffffff',
          bgBottom: '#f8fafc',
          cardBg: '#ffffff',
          cardBorder: '#e2e8f0',
          textPrimary: '#0f172a',
          textSecondary: '#475569',
          textMuted: '#94a3b8',
          upColor: '#f43f5e',
          upBg: 'rgba(244, 63, 94, 0.12)',
          upRowHighlight: 'rgba(244, 63, 94, 0.10)',
          downColor: '#10b981',
          downBg: 'rgba(16, 185, 129, 0.12)',
          downRowHighlight: 'rgba(16, 185, 129, 0.10)',
          flatColor: '#64748b',
          flatBg: 'rgba(100, 116, 139, 0.12)',
          gridLine: '#f1f5f9',
          axisLine: '#94a3b8',
          badgeBg: 'rgba(244, 63, 94, 0.09)',
          badgeBorder: 'rgba(244, 63, 94, 0.28)',
          badgeText: '#9f1239'
        },
        mist_minimal: {
          id: 'mist_minimal',
          name: '雾蓝极简',
          isDark: false,
          swatches: ['#f1f6f9', '#366b9a', '#be6e5c'],
          bgTop: '#f1f6f9',
          bgBottom: '#e6edf4',
          cardBg: '#ffffff',
          cardBorder: '#d6e1ea',
          textPrimary: '#203047',
          textSecondary: '#52657a',
          textMuted: '#708399',
          upColor: '#366b9a',
          upBg: 'rgba(54, 107, 154, 0.11)',
          upRowHighlight: 'rgba(54, 107, 154, 0.10)',
          downColor: '#be6e5c',
          downBg: 'rgba(190, 110, 92, 0.11)',
          downRowHighlight: 'rgba(190, 110, 92, 0.10)',
          flatColor: '#71859a',
          flatBg: 'rgba(113, 133, 154, 0.12)',
          gridLine: '#dce6ef',
          axisLine: '#8295aa',
          badgeBg: 'rgba(54, 107, 154, 0.08)',
          badgeBorder: 'rgba(54, 107, 154, 0.24)',
          badgeText: '#274e77'
        },
        obsidian_mist: {
          id: 'obsidian_mist',
          name: '曜石冷墨',
          isDark: true,
          bgTop: '#131B26',
          bgBottom: '#0B1018',
          cardBg: '#101722',
          cardBorder: '#283548',
          textPrimary: '#F1F5FA',
          textSecondary: '#9FB0C4',
          textMuted: '#6E8199',
          upColor: '#67C3F3',
          upBg: 'rgba(103, 195, 243, 0.14)',
          upRowHighlight: 'rgba(103, 195, 243, 0.11)',
          downColor: '#E29D78',
          downBg: 'rgba(226, 157, 120, 0.14)',
          downRowHighlight: 'rgba(226, 157, 120, 0.11)',
          flatColor: '#8EA1B8',
          flatBg: 'rgba(142, 161, 184, 0.12)',
          gridLine: '#202B3B',
          axisLine: '#566A82',
          badgeBg: 'rgba(103, 195, 243, 0.09)',
          badgeBorder: 'rgba(103, 195, 243, 0.27)',
          badgeText: '#67C3F3'
        },
        carbon_minimal: {
          id: 'carbon_minimal',
          name: '纯碳极夜',
          isDark: true,
          bgTop: '#141416',
          bgBottom: '#09090B',
          cardBg: '#101012',
          cardBorder: '#2C2C32',
          textPrimary: '#F4F4F5',
          textSecondary: '#A1A1AA',
          textMuted: '#71717A',
          upColor: '#EAB664',
          upBg: 'rgba(234, 182, 100, 0.14)',
          upRowHighlight: 'rgba(234, 182, 100, 0.11)',
          downColor: '#8FA1B5',
          downBg: 'rgba(143, 161, 181, 0.14)',
          downRowHighlight: 'rgba(143, 161, 181, 0.11)',
          flatColor: '#9898A2',
          flatBg: 'rgba(152, 152, 162, 0.12)',
          gridLine: '#222227',
          axisLine: '#585862',
          badgeBg: 'rgba(234, 182, 100, 0.09)',
          badgeBorder: 'rgba(234, 182, 100, 0.27)',
          badgeText: '#EAB664'
        }
      };

  // Poster edge spacing relative to design width.
  const layout = Object.freeze({
    outerInsetRatio:0.0213
  });
  // Keep numeric-only eligibility format-specific; share the actual token splitting.
  const NUMERIC_TOKEN=/[+\-−]?\d+(?:[.,:/–-]\d+)*(?:[%％×]|pp)?/g;
  function numericTextRuns(value, numericPattern){
    const raw=String(value??'');
    if(!numericPattern.test(raw.trim()))return [{text:raw,number:false}];
    const runs=[];let last=0;
    for(const m of raw.matchAll(NUMERIC_TOKEN)){
      if(m.index>last)runs.push({text:raw.slice(last,m.index),number:false});
      runs.push({text:m[0],number:true});last=m.index+m[0].length;
    }
    if(last<raw.length)runs.push({text:raw.slice(last),number:false});
    return runs.length?runs:[{text:raw,number:false}];
  }
  const palettes = Object.freeze(Object.fromEntries(
    Object.entries(RAW_PALETTES).map(([id, base]) => [
      id, Object.freeze({
        ...base,
        // Light themes share a white foreground; dark themes use their own panel.
        cardBg:base.isDark?base.cardBg:'#ffffff',
        swatches:Object.freeze([base.bgTop,base.upColor,base.downColor])
      })
    ])
  ));
  const estimatorPalettes = Object.freeze(Object.fromEntries(
    Object.entries(palettes).map(([id,p]) => {
      return [id,Object.freeze({
        id:p.id, name:p.name, isDark:p.isDark,
        bg:p.bgTop, bgTop:p.bgTop, bgBottom:p.bgBottom,
        panel:p.cardBg, panel2:p.upRowHighlight,
        ink:p.textPrimary, sub:p.textSecondary, muted:p.textMuted,
        hair:p.cardBorder, gridLine:p.gridLine, axisLine:p.axisLine,
        // In a ranking, primary=leader and secondary=ordinary bar.
        // In market share, up/down retain their trend semantics.
        bar:p.downColor, bar2:p.upColor, accent:p.upColor,
        primary:p.upColor, secondary:p.downColor,
        warn:p.downColor, track:p.gridLine,
        swatches:p.swatches
      })];
    })
  ));
  root.PosterThemes = Object.freeze({
    palettes, estimatorPalettes, layout, numericTextRuns
  });
})(typeof window !== 'undefined' ? window : globalThis);
