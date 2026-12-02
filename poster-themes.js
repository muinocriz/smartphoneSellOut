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
        graphite_apricot: {
          id: 'graphite_apricot',
          name: '石墨暖杏',
          isDark: true,
          bgTop: '#29221E',
          bgBottom: '#141211',
          cardBg: '#231F1D',
          cardBorder: '#51453E',
          textPrimary: '#FFF5EB',
          textSecondary: '#DAC8BB',
          textMuted: '#BBA89C',
          upColor: '#FFD09E',
          upBg: 'rgba(255, 208, 158, 0.14)',
          upRowHighlight: 'rgba(255, 208, 158, 0.11)',
          downColor: '#A3B9D1',
          downBg: 'rgba(163, 185, 209, 0.14)',
          downRowHighlight: 'rgba(163, 185, 209, 0.11)',
          flatColor: '#C3B4A9',
          flatBg: 'rgba(195, 180, 169, 0.12)',
          gridLine: '#413731',
          axisLine: '#927B6E',
          badgeBg: 'rgba(255, 208, 158, 0.09)',
          badgeBorder: 'rgba(255, 208, 158, 0.27)',
          badgeText: '#FFD09E'
        },
        near_black: {
          id: 'near_black',
          name: '暗黑',
          isDark: true,
          bgTop: '#181818',
          bgBottom: '#070707',
          cardBg: '#111111',
          cardBorder: '#373737',
          textPrimary: '#F2F2F2',
          textSecondary: '#C9C9C9',
          textMuted: '#A7A7A7',
          upColor: '#ECECEC',
          upBg: 'rgba(236, 236, 236, 0.14)',
          upRowHighlight: 'rgba(236, 236, 236, 0.11)',
          downColor: '#929292',
          downBg: 'rgba(146, 146, 146, 0.14)',
          downRowHighlight: 'rgba(146, 146, 146, 0.11)',
          flatColor: '#B5B5B5',
          flatBg: 'rgba(181, 181, 181, 0.12)',
          gridLine: '#2D2D2D',
          axisLine: '#767676',
          badgeBg: 'rgba(236, 236, 236, 0.09)',
          badgeBorder: 'rgba(236, 236, 236, 0.27)',
          badgeText: '#ECECEC'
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
