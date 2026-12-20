// Values are in a 500 × 500 pose cell. A shared contact point, not the
// centre of the bitmap, keeps toes, pot, beaks and book on their marks.
export const home={
 moth:{scene:'rail',title:'守夜',action:'點亮船燈',line:'我去換燈芯的時候，才發現牠守了整夜。'},
 frog:{scene:'railDay',title:'借風',action:'請牠鼓帆',line:'風停了。牠深吸一口氣，帆又鼓了起來。',pins:[[263,414],[238,413],[265,397],[222,397]]},
 crab:{scene:'railDay',title:'解結',action:'遞上繩結',line:'纜繩一鬆，牠就把兩隻鉗子舉得老高。',pins:[[263,419],[248,419],[262,421],[246,421]]},
 newt:{scene:'cabin',title:'暖茶',action:'輕叩壺蓋',line:'最後一杯茶還溫著。牠在壺蓋上睡著了。',pins:[[252,455],[236,455],[252,436],[236,436]]},
 bird:{scene:'rail',title:'報更',action:'敲響銅鈴',line:'牠連啄兩下銅鈴。遠方的燈塔回了一聲。',pins:[[306,420],[271,421],[265,391],[277,399]]},
 tortoise:{scene:'railDay',title:'小山',action:'陪牠走一步',line:'卸下整座城以後，牠挑了一顆發芽的石頭。',pins:[[278,422],[258,426],[277,413],[255,415]]},
 heron:{scene:'mast',title:'打盹',action:'捎來一陣風',line:'一陣風把牠吹醒了。那隻腳一步也沒挪。',pins:[[237,459],[215,458],[241,457],[213,459]]},
 puffer:{scene:'lagoon',title:'數浪',action:'一起吐泡泡',line:'一、二、三……正要轉身，第四個泡泡追了上來。',pins:[[260,244],[242,226],[267,228],[253,233]]},
 otter:{scene:'lagoon',title:'送花',action:'接過那朵蓮',line:'牠在船邊等了好久，等我空出手來接花。',pins:[[254,446],[246,446],[262,440],[248,440]]},
 squid:{scene:'cabin',title:'添墨',action:'攤開手記',line:'手記多了一滴墨。再看一眼，是一艘小船。',pins:[[272,410],[270,409],[266,419],[274,417]]},
 mouse:{scene:'cabin',title:'分月',action:'分一塊餅乾',line:'牠收好桌上的碎屑，留了半彎月亮給我。',pins:[[253,404],[265,404],[261,404],[264,405]]},
 eel:{scene:'stern',title:'引路',action:'跟著尾燈游',line:'尾燈照不到的地方，還有一線金光陪我回港。',pins:[[448,244],[421,200],[447,197],[431,241]]}
};
export const timing={quiet:2.64,enter:2.92,aboard:4.85};
export const lengths=(idx)=>[timing.quiet,timing.enter,timing.aboard+(idx===11?1.85:0)];
