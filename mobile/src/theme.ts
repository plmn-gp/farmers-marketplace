export const color = {
  green:'#245C3B', sage:'#DDE9D8', orange:'#E98B32', cream:'#FFFEFA',
  ink:'#202820', muted:'#434F45', border:'#DED9CE', white:'#FFFFFF', water:'#C6DFE6',
  danger:'#A33A2B', brown:'#5C330C', brand:'#0C5C00',
};
export const font = { regular:'InterRegular', medium:'InterMedium', bold:'InterSemiBold', title:'InterBold' };

// The only text sizes in the app. Nothing goes under 13.
export const text = {
  screen:{ fontFamily:font.title, fontSize:26, letterSpacing:-0.5, color:color.ink },
  product:{ fontFamily:font.title, fontSize:28, letterSpacing:-0.5, color:color.ink },
  sub:{ fontFamily:font.title, fontSize:22, letterSpacing:-0.5, color:color.ink },
  producer:{ fontFamily:font.title, fontSize:19, color:color.ink },
  strong:{ fontFamily:font.bold, fontSize:16, color:color.ink },
  body:{ fontFamily:font.regular, fontSize:16, lineHeight:23, color:color.ink },
  link:{ fontFamily:font.bold, fontSize:16, color:color.green },
  danger:{ fontFamily:font.bold, fontSize:16, color:color.danger },
  secondary:{ fontFamily:font.regular, fontSize:15, lineHeight:21, color:color.muted },
  caption:{ fontFamily:font.regular, fontSize:14, lineHeight:19, color:color.muted },
  small:{ fontFamily:font.medium, fontSize:13, color:color.ink },
  error:{ fontFamily:font.medium, fontSize:15, lineHeight:21, color:color.danger },
} as const;
