// 病例的輕量目錄（只放首頁、大廳、圖鑑和進度算得上的欄位，不含題目和內文）。
// 完整病例拆在 chapters/ 裡，點進去再載入；progress.test.ts 會核對這份目錄和 CASES 一致。
import type { CaseDef } from '../core/types.ts';

export type ChapterKey = 1 | 2 | 3 | 4 | 5 | 'finale';
export interface CaseMeta {
  id: string;
  complaint: string;
  complaintName: string;
  title: string;
  chapter: ChapterKey;
  patient: CaseDef['patient'];
  scene: CaseDef['scene'];
  answer: { truth: string };
  tellCount: number;
}

export const FINALE_ID = 'c01e';
export const CATALOG: readonly CaseMeta[] = [
  {"id":"c01a","complaint":"chest-pain","complaintName":"胸痛","title":"鐘聲之前","chapter":1,"patient":{"name":"林秋","age":58,"sex":"男","job":"港口的燈匠","look":"lin","pronoun":"他"},"scene":"ward","answer":{"truth":"cardiac"},"tellCount":10},
  {"id":"c01b","complaint":"chest-pain","complaintName":"胸痛","title":"同一張面孔","chapter":1,"patient":{"name":"簡晴","age":42,"sex":"女","job":"碼頭的搬運工","look":"jian","pronoun":"她"},"scene":"ward","answer":{"truth":"msk"},"tellCount":10},
  {"id":"c01c","complaint":"chest-pain","complaintName":"胸痛","title":"慢慢來的那一隻","chapter":1,"patient":{"name":"莫桐","age":67,"sex":"男","job":"退休的船塢填縫工","look":"tong","pronoun":"他"},"scene":"ward-rain","answer":{"truth":"tumor"},"tellCount":10},
  {"id":"c01d","complaint":"chest-pain","complaintName":"胸痛","title":"靠岸的那天早上","chapter":1,"patient":{"name":"阮舟","age":35,"sex":"女","job":"遠洋貨船的帳房","look":"zhou","pronoun":"她"},"scene":"dock","answer":{"truth":"vascular"},"tellCount":10},
  {"id":"c02a","complaint":"dyspnea","complaintName":"喘","title":"躺不平的夜","chapter":2,"patient":{"name":"駱松","age":70,"sex":"男","job":"退休的老船長","look":"song","pronoun":"他"},"scene":"wind","answer":{"truth":"cardiac"},"tellCount":10},
  {"id":"c02b","complaint":"dyspnea","complaintName":"喘","title":"吐不出去的氣","chapter":2,"patient":{"name":"霍樟","age":66,"sex":"男","job":"燻魚坊的師傅","look":"zhang","pronoun":"他"},"scene":"wind","answer":{"truth":"airway"},"tellCount":10},
  {"id":"c02c","complaint":"dyspnea","complaintName":"喘","title":"啞掉的拍賣聲","chapter":2,"patient":{"name":"柯蒲","age":52,"sex":"男","job":"漁市的拍賣人","look":"pu","pronoun":"他"},"scene":"wind-rain","answer":{"truth":"infect"},"tellCount":8},
  {"id":"c02d","complaint":"dyspnea","complaintName":"喘","title":"桅杆下的一刺","chapter":2,"patient":{"name":"岳楊","age":24,"sex":"男","job":"修桅杆的索具工","look":"yang","pronoun":"他"},"scene":"dock","answer":{"truth":"sudden"},"tellCount":8},
  {"id":"c03a","complaint":"abdomen","complaintName":"腹痛","title":"晚餐之後","chapter":2,"patient":{"name":"方苓","age":46,"sex":"女","job":"港邊炸魚攤的老闆娘","look":"ling","pronoun":"她"},"scene":"market","answer":{"truth":"biliary"},"tellCount":10},
  {"id":"c03b","complaint":"abdomen","complaintName":"腹痛","title":"從肚臍開始的","chapter":2,"patient":{"name":"邵棠","age":19,"sex":"男","job":"船塢的學徒","look":"tang","pronoun":"他"},"scene":"market-rain","answer":{"truth":"appendix"},"tellCount":9},
  {"id":"c03c","complaint":"abdomen","complaintName":"腹痛","title":"祭典的隔天","chapter":2,"patient":{"name":"龔椿","age":48,"sex":"男","job":"酒坊的釀酒師","look":"chun","pronoun":"他"},"scene":"market","answer":{"truth":"pancreas"},"tellCount":8},
  {"id":"c03d","complaint":"abdomen","complaintName":"腹痛","title":"左邊的那個結","chapter":2,"patient":{"name":"鄔桃","age":63,"sex":"女","job":"麵包坊的老闆娘","look":"tao","pronoun":"她"},"scene":"market","answer":{"truth":"diverticulum"},"tellCount":8},
  {"id":"c04a","complaint":"fever","complaintName":"發燒","title":"不是著涼","chapter":3,"patient":{"name":"溫荷","age":34,"sex":"女","job":"碼頭補網的女工","look":"he","pronoun":"她"},"scene":"sun","answer":{"truth":"urinary"},"tellCount":7},
  {"id":"c04b","complaint":"fever","complaintName":"發燒","title":"襪子底下","chapter":3,"patient":{"name":"涂柏","age":71,"sex":"男","job":"退休的老漁夫","look":"bai","pronoun":"他"},"scene":"sun","answer":{"truth":"skin"},"tellCount":8},
  {"id":"c04c","complaint":"fever","complaintName":"發燒","title":"還沒好的感冒","chapter":3,"patient":{"name":"池榆","age":47,"sex":"男","job":"遠洋貨船上的廚子","look":"yu","pronoun":"他"},"scene":"sun-rain","answer":{"truth":"lung"},"tellCount":7},
  {"id":"c04d","complaint":"fever","complaintName":"發燒","title":"第三包藥","chapter":3,"patient":{"name":"尤杉","age":45,"sex":"男","job":"船塢的修船木匠","look":"shan","pronoun":"他"},"scene":"sun","answer":{"truth":"other"},"tellCount":7},
  {"id":"c05a","complaint":"headache","complaintName":"頭痛","title":"又是那一種痛","chapter":3,"patient":{"name":"喬芸","age":29,"sex":"女","job":"公會帳房的書記","look":"yun","pronoun":"她"},"scene":"archive","answer":{"truth":"primary"},"tellCount":8},
  {"id":"c05b","complaint":"headache","complaintName":"頭痛","title":"這一次不一樣","chapter":3,"patient":{"name":"魏葵","age":52,"sex":"女","job":"魚市的秤手","look":"kui","pronoun":"她"},"scene":"archive","answer":{"truth":"bleed"},"tellCount":8},
  {"id":"c05c","complaint":"headache","complaintName":"頭痛","title":"不是宿醉","chapter":3,"patient":{"name":"賀楓","age":24,"sex":"男","job":"貨船上的甲板水手","look":"feng","pronoun":"他"},"scene":"dock","answer":{"truth":"infect"},"tellCount":8},
  {"id":"c05d","complaint":"headache","complaintName":"頭痛","title":"早上的頭痛","chapter":3,"patient":{"name":"季蘭","age":58,"sex":"女","job":"染坊的老闆娘","look":"lan","pronoun":"她"},"scene":"archive-rain","answer":{"truth":"pressure"},"tellCount":8},
  {"id":"c06a","complaint":"back-pain","complaintName":"背痛","title":"彎下去的那一刻","chapter":4,"patient":{"name":"石竹","age":38,"sex":"男","job":"碼頭的搬運工","look":"c06a","pronoun":"他"},"scene":"yard","answer":{"truth":"msk"},"tellCount":7},
  {"id":"c06b","complaint":"back-pain","complaintName":"背痛","title":"坐不住","chapter":4,"patient":{"name":"甘棗","age":45,"sex":"男","job":"鹽倉的帳房","look":"c06b","pronoun":"他"},"scene":"yard-rain","answer":{"truth":"urinary"},"tellCount":7},
  {"id":"c06c","complaint":"back-pain","complaintName":"背痛","title":"沒有感覺的地方","chapter":4,"patient":{"name":"藍桂","age":44,"sex":"女","job":"織帆的女工","look":"c06c","pronoun":"她"},"scene":"yard","answer":{"truth":"spine"},"tellCount":8},
  {"id":"c06d","complaint":"back-pain","complaintName":"背痛","title":"跳動的腰痛","chapter":4,"patient":{"name":"辛桑","age":72,"sex":"男","job":"退休的船東","look":"c06d","pronoun":"他"},"scene":"dock","answer":{"truth":"vascular"},"tellCount":7},
  {"id":"c07a","complaint":"leg-pain","complaintName":"腳痛","title":"被單都碰不得","chapter":4,"patient":{"name":"戚杏","age":52,"sex":"男","job":"港邊酒館的老闆","look":"c07a","pronoun":"他"},"scene":"boar","answer":{"truth":"joint"},"tellCount":8},
  {"id":"c07b","complaint":"leg-pain","complaintName":"腳痛","title":"不是坐麻了","chapter":4,"patient":{"name":"樂梧","age":68,"sex":"男","job":"退休的領港人","look":"c07b","pronoun":"他"},"scene":"boar-rain","answer":{"truth":"vascular"},"tellCount":8},
  {"id":"c07c","complaint":"leg-pain","complaintName":"腳痛","title":"沒有歪的那條腿","chapter":4,"patient":{"name":"孟榛","age":27,"sex":"男","job":"船塢的鉚工","look":"c07c","pronoun":"他"},"scene":"dock","answer":{"truth":"bone"},"tellCount":8},
  {"id":"c07d","complaint":"leg-pain","complaintName":"腳痛","title":"痛的不是腳","chapter":4,"patient":{"name":"祁柳","age":58,"sex":"女","job":"魚市的攤販","look":"c07d","pronoun":"她"},"scene":"boar","answer":{"truth":"nerve"},"tellCount":8},
  {"id":"c08a","complaint":"swelling","complaintName":"腫脹","title":"穿不下的鞋","chapter":4,"patient":{"name":"紀蓮","age":34,"sex":"女","job":"染坊的女工","look":"c08a","pronoun":"她"},"scene":"whirl","answer":{"truth":"renal"},"tellCount":7},
  {"id":"c08b","complaint":"swelling","complaintName":"腫脹","title":"坐著睡的人","chapter":4,"patient":{"name":"穆槐","age":76,"sex":"男","job":"退休的鐘匠","look":"c08b","pronoun":"他"},"scene":"whirl-rain","answer":{"truth":"cardiac"},"tellCount":8},
  {"id":"c08c","complaint":"swelling","complaintName":"腫脹","title":"放了兩次的裙頭","chapter":4,"patient":{"name":"譚菊","age":57,"sex":"女","job":"醬園的老闆娘","look":"c08c","pronoun":"她"},"scene":"whirl","answer":{"truth":"hepatic"},"tellCount":8},
  {"id":"c08d","complaint":"swelling","complaintName":"腫脹","title":"套不進去的靴子","chapter":4,"patient":{"name":"包梨","age":41,"sex":"女","job":"遠洋商船的管事","look":"c08d","pronoun":"她"},"scene":"dock","answer":{"truth":"local"},"tellCount":8},
  {"id":"c09a","complaint":"excreta","complaintName":"排泄物異常","title":"黑的要講","chapter":5,"patient":{"name":"寧樺","age":63,"sex":"男","job":"箍木桶的木桶匠","look":"c09a","pronoun":"他"},"scene":"lotus","answer":{"truth":"upper"},"tellCount":8},
  {"id":"c09b","complaint":"excreta","complaintName":"排泄物異常","title":"他說是痔瘡","chapter":5,"patient":{"name":"聞檀","age":56,"sex":"男","job":"香料鋪的掌櫃","look":"c09b","pronoun":"他"},"scene":"lotus-rain","answer":{"truth":"lower"},"tellCount":8},
  {"id":"c09c","complaint":"excreta","complaintName":"排泄物異常","title":"不痛的紅","chapter":5,"patient":{"name":"厲芹","age":60,"sex":"男","job":"調漆上漆的漆匠","look":"c09c","pronoun":"他"},"scene":"lotus","answer":{"truth":"urinary"},"tellCount":8},
  {"id":"c09d","complaint":"excreta","complaintName":"排泄物異常","title":"三件小事","chapter":5,"patient":{"name":"雷榕","age":69,"sex":"女","job":"乾貨行的老闆娘","look":"c09d","pronoun":"她"},"scene":"lotus","answer":{"truth":"biliary"},"tellCount":7},
  {"id":"c10a","complaint":"rash","complaintName":"皮膚疹子","title":"繞不成一圈的蛇","chapter":5,"patient":{"name":"鄒薇","age":67,"sex":"女","job":"茶館的老闆娘","look":"c10a","pronoun":"她"},"scene":"circe","answer":{"truth":"infect"},"tellCount":7},
  {"id":"c10b","complaint":"rash","complaintName":"皮膚疹子","title":"很平常的疹子","chapter":5,"patient":{"name":"韋茜","age":31,"sex":"女","job":"海產攤的幫手","look":"c10b","pronoun":"她"},"scene":"dock","answer":{"truth":"allergy"},"tellCount":7},
  {"id":"c10c","complaint":"rash","complaintName":"皮膚疹子","title":"粉底下的蝴蝶","chapter":5,"patient":{"name":"麥萱","age":26,"sex":"女","job":"繡坊的繡娘","look":"c10c","pronoun":"她"},"scene":"circe-rain","answer":{"truth":"immune"},"tellCount":7},
  {"id":"c10d","complaint":"rash","complaintName":"皮膚疹子","title":"壓不掉的紅點","chapter":5,"patient":{"name":"申蓉","age":35,"sex":"女","job":"藥鋪的夥計","look":"c10d","pronoun":"她"},"scene":"circe","answer":{"truth":"bleed"},"tellCount":7},
  {"id":"c11a","complaint":"weight-loss","complaintName":"體重減輕","title":"越吃越瘦","chapter":5,"patient":{"name":"晏梅","age":33,"sex":"女","job":"帆廠畫帆的畫工","look":"c11a","pronoun":"她"},"scene":"quiet","answer":{"truth":"endocrine"},"tellCount":8},
  {"id":"c11b","complaint":"weight-loss","complaintName":"體重減輕","title":"那一包胃散","chapter":5,"patient":{"name":"屠楠","age":64,"sex":"男","job":"市場肉鋪的老闆","look":"c11b","pronoun":"他"},"scene":"quiet-rain","answer":{"truth":"tumor"},"tellCount":7},
  {"id":"c11c","complaint":"weight-loss","complaintName":"體重減輕","title":"最後才說的那一句","chapter":5,"patient":{"name":"席橘","age":29,"sex":"男","job":"跑霧港和鄰鎮的信差","look":"c11c","pronoun":"他"},"scene":"quiet","answer":{"truth":"gut"},"tellCount":7},
  {"id":"c11d","complaint":"weight-loss","complaintName":"體重減輕","title":"一個人的飯桌","chapter":5,"patient":{"name":"裴柚","age":78,"sex":"男","job":"退休的老船匠","look":"c11d","pronoun":"他"},"scene":"quiet","answer":{"truth":"mind"},"tellCount":8},
  {"id":"c12a","complaint":"paresthesia","complaintName":"感覺異常","title":"看不見的襪子","chapter":5,"patient":{"name":"汪茗","age":54,"sex":"男","job":"茶商","look":"c12a","pronoun":"他"},"scene":"shade","answer":{"truth":"nerve"},"tellCount":8},
  {"id":"c12b","complaint":"paresthesia","complaintName":"感覺異常","title":"最後一次正常","chapter":5,"patient":{"name":"焦菱","age":66,"sex":"女","job":"當鋪的掌櫃","look":"c12b","pronoun":"她"},"scene":"shade-rain","answer":{"truth":"brain"},"tellCount":8},
  {"id":"c12c","complaint":"paresthesia","complaintName":"感覺異常","title":"黑暗裡的台階","chapter":5,"patient":{"name":"鮑藤","age":62,"sex":"男","job":"退休的廚子","look":"c12c","pronoun":"他"},"scene":"shade","answer":{"truth":"cord"},"tellCount":7},
  {"id":"c12d","complaint":"paresthesia","complaintName":"感覺異常","title":"上台之前","chapter":5,"patient":{"name":"祝葦","age":28,"sex":"女","job":"歌樓的歌手","look":"c12d","pronoun":"她"},"scene":"shade","answer":{"truth":"metabolic"},"tellCount":7},
  {"id":"c01e","complaint":"chest-pain","complaintName":"胸痛","title":"還撐得住","chapter":"finale","patient":{"name":"歐律克勒亞","age":71,"sex":"女","job":"燈塔的守燈人","look":"dong","pronoun":"她"},"scene":"tower","answer":{"truth":"cardiac"},"tellCount":10},
];
export const metaById = (id: string): CaseMeta => CATALOG.find((c) => c.id === id)!;
