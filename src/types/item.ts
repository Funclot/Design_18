export interface Stock {symbol:string; name:string; sector:string; description:string; prices:number[]}
export type LoadState = {kind:'loading'|'error'}|{kind:'success';stocks:Stock[]};