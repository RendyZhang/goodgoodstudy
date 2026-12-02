const audio = {lang:'en-US'};

function choose(prompt,correct,wrong,explanation,details={}) {
  return {kind:'choice',prompt,options:[correct,...wrong],answer:0,explanation,...details};
}

function spell(word,meaning) {
  return {kind:'input',prompt:'听音后，按英文拼写。',context:`意思：${meaning}`,answers:[word],listen:word,
    hint:'重听单词。先写下你能辨认的开头和结尾，再根据声音检查中间的字母。',explanation:`参考拼写：${word}（${meaning}）。`,...audio};
}

function initialSounds(words,letters) {
  return words.map((word,i)=>choose('听这个词，选出开头的字母。',letters[i],letters.filter((_,j)=>j!==i).slice(0,3),
    `单词 ${word} 的开头是 ${letters[i]}。字母名和它在单词中的发音可以不同。`,
    {listen:word,hint:'重听单词，只听开头的第一个音。再想想哪个选项在单词开头能发这个音。',...audio}));
}

function silentE(stem,word,correct,rule) {
  const wrong=['a-e','i-e','o-e','u-e'].filter(value=>value!==correct);
  return choose('听音后，选择要依次填入两个空格的字母。',correct,wrong,`拼成 ${word}。${rule}`,
    {context:stem,listen:word,hint:'重听元音的声音。试着把几个选项放进空格，读一读哪一个和音频一样。',...audio});
}

function wordSound(word,prompt,correct,wrong,explanation) {
  return choose(prompt,correct,wrong,explanation,{listen:word,...audio});
}

function groupReading(context,...questions) {
  return questions.map(([prompt,correct,wrong,explanation])=>choose(prompt,correct,wrong,explanation,{context}));
}

function reply(context,correct,wrong,explanation) {
  return choose('选一句能接上情景的话。',correct,wrong,explanation,{context});
}

function ordered(prompt,lines,explanation,context) {
  const tiles=lines.length===3 ? [lines[2],lines[0],lines[1]] : [lines[2],lines[0],lines[3],lines[1]];
  return {kind:'sort',prompt,context,tiles,order:lines.map(line=>tiles.indexOf(line)),explanation};
}

function project(prompt,example,...checklist) {
  return {kind:'write',prompt,example,checklist,explanation:'把自己的内容和自查项逐一对照。示例展示了可以怎样组织信息。'};
}

function revision(title,dialogue,questions,reading,writing) {
  return {
    title,
    conversation:questions.map(([prompt,correct,wrong,explanation])=>choose(prompt,correct,wrong,explanation,{listen:dialogue,...audio})),
    reading,
    project:writing,
  };
}

function unit(title,words,sound,conversation,reading,writing) {
  return {title,words,sound,conversation,reading,project:writing};
}

const gradeThreeUpper = [
  unit('Unit 1 Making friends', [['hello','你好'],['smile','微笑'],['friend','朋友']],
    initialSounds(['apple','book','cat','dog'],['A','B','C','D']), [],
    groupReading('图卡 1：Lin waves to Jo. 图卡 2：Jo drops a pencil. Lin picks it up. 图卡 3：Lin and Jo read a book together.',
      ['哪张卡的动作可以用 Hi! 来发出问候？','图卡 1',['图卡 2','图卡 3'],'wave 表示挥手，图卡 1 可以配一句 Hi!'],
      ['谁帮忙捡起铅笔？','Lin',['Jo','没有人'],'Lin picks it up. 中的 it 指的是铅笔。']),
    project('做一张交友行动卡。写一句问候、一次友好行动和一句回应，可以使用虚构角色。','Hello, Mia! Let’s read together. — Good idea!','写了一句问候','写了能一起做的事','有一句接得上的回应')),
  unit('Unit 2 Different families', [['mother','母亲'],['brother','兄弟'],['grandma','奶奶或外婆']],
    initialSounds(['egg','fish','goat','hat'],['E','F','G','H']),
    [reply('你指着一张家庭照片。Jo: Who’s she? 她是你的姐姐。','She’s my sister.',['He’s my brother.','She’s a teacher.'],'用 She’s my sister 回答照片里的人与你的关系。'),
      reply('Lin: Is he your grandpa? 他是你的父亲。','No. He’s my father.',['Yes, he is.','No. She’s my mother.'],'先否定猜测，再用 he 说明真实的家庭关系。')],
    groupReading('On Bill’s family card: Kim is Bill’s mother. Ben is Bill’s brother. Aunt May reads with Kim.',
      ['Ben 和 Bill 是什么关系？','兄弟',['父子','同学'],'Ben is Bill’s brother. 中的 brother 就是兄弟。'],
      ['May 和谁一起读书？','Kim',['Ben','Bill'],'Aunt May reads with Kim. 说明 May 和 Kim 一起读书。']),
    project('给一个虚构的家庭图写三句英语介绍，再读给同伴听。','This is my family. She’s my mother. He’s my brother.','开头点明介绍家庭','用 she 或 he 指代人物','至少介绍两种家庭关系')),
  unit('Unit 3 Amazing animals', [['rabbit','兔子'],['tiger','老虎'],['tail','尾巴']],
    initialSounds(['ink','jam','kite','leg'],['I','J','K','L']),
    [reply('一只兔子就在你眼前。朋友问：What’s this?','It’s a rabbit.',['It’s a tiger.','It’s red.'],'this 指近处，回答要说出眼前动物的名字。'),
      reply('远处有一只猴子。你想问那是什么。','What’s that?',['What’s this?','Where is my monkey?'],'that 指较远的物品或动物。')],
    groupReading('Card A: This animal has long ears and a short tail. It hops. Card B: This animal has stripes. It looks like a big cat.',
      ['哪张卡描述 rabbit？','Card A',['Card B','Both cards'],'长耳朵和跳跃是这张卡内判断兔子的线索。'],
      ['Card B 的哪一个词说明身上有条纹？','stripes',['hops','ears'],'stripes 意思是条纹。']),
    project('选一种动物，写一张英文介绍卡。用一个动物名、一个身体特征和一个动作。','This is a rabbit. It has long ears. It can hop.','写出动物名称','身体特征和该动物匹配','用 can 加动作词')),
  unit('Unit 4 Plants around us', [['apple','苹果'],['water','水'],['sunlight','阳光']],
    initialSounds(['milk','nest','orange','pear'],['M','N','O','P']),
    [reply('菜苗很干。Kim: What does it need?','It needs water.',['It needs a book.','It is a pear.'],'needs 后接植物需要的东西，这里是水。'),
      reply('把花盆放在哪里能让它接触阳光？','Put it by the sunny window.',['Put it in a dark box.','Put a hat on it.'],'sunny window 说明这个位置能晒到太阳。')],
    groupReading('Sun puts Bean A by the window. He gives it water on Monday. Bean B stays in a dark box. It gets the same water.',
      ['哪一盆能在窗边得到阳光？','Bean A',['Bean B','Neither bean'],'Bean A 在窗边，Bean B 在黑暗的盒子里。'],
      ['星期一照料 Bean A 时做了什么？','给它浇水',['给叶片着色','换成一盆花'],'gives it water 就是给它水。']),
    project('给一种植物做照料图的文字说明。用英文标出它的位置、需要的东西和照料动作。','Bean plant. Put it by the window. It needs light and water. Water it when the soil is dry.','说出植物名称','写出一个摆放地点','写出两项需要与一个照料动作')),
  unit('Unit 5 The colourful world', [['red','红色'],['yellow','黄色'],['green','绿色']],
    initialSounds(['queen','red','sun','ten'],['Q','R','S','T']),
    [reply('Kai: What colour do you like? 你喜欢蓝色。','I like blue.',['I have two pens.','It is a blue bag.'],'I like 后接喜欢的颜色可以直接回答。'),
      reply('用颜料做颜色实验：把蓝色和黄色颜料混合。你可以描述得到的颜色。','Blue and yellow make green.',['Red and white make green.','Green and blue make yellow.'],'这里说的是颜料，蓝色加黄色通常得到绿色。')],
    groupReading('Colour hunt legend: green = leaves, blue = the sky, red = the school gate. At the gate, Mo draws a star. Under a tree, he draws a leaf.',
      ['图例中校门用什么颜色？','Red',['Blue','Green'],'red = the school gate，等号在图例中表示对应。'],
      ['如果要按图例给树下那片叶子着色，该用什么？','Green',['Red','Blue'],'树下画的是 leaf，图例为 leaves 选绿色。']),
    project('找三样身边常见物品，用英文给颜色图写标签。可以再写出你最喜欢的颜色。','Red: a bag. Blue: a pencil. Green: a leaf. I like blue.','三个标签都有颜色词','每个颜色都和一件物品配对','说出自己喜欢的一种颜色')),
  unit('Unit 6 Useful numbers', [['three','三'],['seven','七'],['ten','十']],
    [...initialSounds(['up','vest','water','yellow','zebra'],['U','V','W','Y','Z']),
      wordSound('box','听 box，选出写在末尾、读成 /ks/ 的字母。','X',['S','K'],'box 的尾字母 x 发 /ks/；这与字母名 X 不同。')],
    [reply('桌面有五支铅笔。你问同伴它们有多少支。','How many pencils?',['How old are you?','What colour is the pencil?'],'How many 后用复数 pencils 问数量。'),
      reply('How many balls? 你数到六个。','Six balls.',['I’m six.','The ball is blue.'],'six balls 回答球的数量，I’m six 回答年龄。')],
    groupReading('On a party table: Mia, age 8. Green box: 6 cakes. Table 3: pencils and cards.',
      ['数字 8 在这里表示什么？','Mia 的年龄',['蛋糕的数量','桌号'],'age 表示年龄。'],
      ['哪一个数字是给桌子编号的？','3',['6','8'],'Table 3 指的是 3 号桌。']),
    project('做一张数字寻宝卡。用英文分别写一个年龄、一个物品数量、一个号码的提示。','Age: nine. Quantity: four books. Room number: six.','分别写出了三种数字用途','数量和物品名配对','用英文写出至少三个数字')),
  revision('Revision Being a good guest','Mia: Hello, Ben! Ben: Hello, Mia. Come in, please. Mia: Thank you. Ben: Would you like some water? Mia: Yes, please.',[
    ['谁邀请对方进门？','Ben',['Mia','两人都没有'],'Ben 说 Come in, please.'],
    ['Mia 用哪句话礼貌地接受了水？','Yes, please.',['Come in, please.','No, thank you.'],'Yes, please 是礼貌地接受。'],
  ],groupReading('Ben opens the door: “Come in, please.” When Mia arrives, Ben takes her wet umbrella. Before they play, Ben offers her water.',
    ['Ben 做了哪件事照顾客人？','接过湿雨伞',['把湿伞塞进 Mia 的书包','让 Mia 先洗杯子'],'takes her wet umbrella 表明他接过了客人的湿伞。'],
    ['客人在玩之前得到什么？','Water',['A blue hat','An apple'],'Ben offers her water. 说明主人先问客人要不要水。']),
  project('为两位虚构人物写三句做客对话，从敲门问候写到礼貌回应。','Guest: Hello! Host: Come in, please. Guest: Thank you!','开场有一句问候','主人邀请客人进门','客人用了 thank you 或其他礼貌回应')),
];

function letterGap(word,stem,correct,wrong,explanation) {
  return choose('听一听，选出补全这个英文词的字母。',correct,wrong,explanation,{context:stem,listen:word,...audio});
}

const gradeThreeLower = [
  unit('Unit 1 Meeting new people', [['China','中国'],['Canada','加拿大'],['teacher','老师']],
    [silentE('c_k_','cake','a-e','a-e 在 cake 中表示 /eɪ/。'),silentE('n_m_','name','a-e','name 和 cake 有同样的 /eɪ/ 音。')],
    [reply('课堂来了新同学 Leo。让老师认识他。','This is Leo.',['I am Leo.','This is my pencil.'],'This is Leo 用来介绍别人。'),
      reply('你的老师姓 Li，称呼是 Ms。她向你说 Good morning. 选一句回应。','Good morning, Ms Li.',['Good morning, Mr Li.','Good morning, I am Li.'],'Ms Li 是本题给出的正确称呼。')],
    groupReading('Meet Asha. She is from India. Her new friend is Ben. Ben is from Canada.',
      ['人物卡写 Asha，From 一栏应填什么？','India',['Canada','Ben'],'from 后给出来源，Asha is from India。'],
      ['来自 Canada 的同学叫什么？','Ben',['Asha','India'],'Ben is from Canada. 同时给出了姓名和来源。']),
    project('给一位虚构的国际朋友做英文简卡，写姓名、来源和一句问候。','Name: Ava. From: Canada. Hello! I’m Ava.','姓名和来源都有标签','使用正确的地名拼写','能说出一句友好问候')),
  unit('Unit 2 Expressing yourself', [['happy','高兴'],['eyes','眼睛'],['tall','高的']],
    [wordSound('me','听词，选末尾 e 的发音。','/iː/',['/e/','不发音'],'me 的词尾 e 发 /iː/。'),
      letterGap('she','sh_','e',['a','o'],'she 的 e 发 /iː/。不是所有以 e 结尾的词都遵守这条规律，例如 name 的词尾 e 通常不单独发音。')],
    [reply('同伴把书掉了，看上去有些难过。哪一句适合帮助对方？','Let me help you.',['That is my chair.','I have long hair.'],'Let me help you 表示主动提供帮助。'),
      reply('同伴画了一张画送给你。如何友好回应？','Thank you! I like it.',['I’m sad today.','Your picture is mine.'],'先礼貌感谢，再表达你喜欢这份礼物。')],
    groupReading('Toy card: Dot is small. Dot has big ears and two blue eyes. Dot looks happy.',
      ['Dot 的眼睛是什么颜色？','Blue',['Green','Brown'],'two blue eyes 中 blue 说明眼睛颜色。'],
      ['哪一项描述的是 Dot 的耳朵？','Big',['Small','Blue'],'big ears 的 big 描述耳朵大小。']),
    project('给一个想象中的宠物或玩偶写卡片。描述外貌，再加一句它表达情绪时的动作。','This is Pip. It has small ears and big eyes. When it is happy, it jumps.','写出名字','有两个外貌特点','情绪和动作相对应')),
  unit('Unit 3 Learning better', [['pencil','铅笔'],['listen','听'],['ruler','直尺']],
    [silentE('k_t_','kite','i-e','i-e 在 kite 中表示 /aɪ/。'),silentE('t_m_','time','i-e','time 的元音与 kite 相同。')],
    [reply('你在画图，没有尺子。如何礼貌向同学开口？','Can I use your ruler, please?',['This is my ruler.','Give me your ruler.'],'Can I…please? 用来礼貌提出请求。'),
      reply('Jo: Can I borrow your pencil, please? 你愿意借给他。','Sure. Here you are.',['I can see a pencil.','No, it is a ruler.'],'Sure 表示同意，Here you are 在递东西时使用。')],
    groupReading('At the learning station, Sam reads a word card. Jia listens to a recording. Bo feels a shape with his hands.',
      ['谁利用耳朵学习？','Jia',['Sam','Bo'],'listens to a recording 表示听录音。'],
      ['Bo 用手做了什么？','摸一个形状',['翻开书','写一个词'],'feels a shape with his hands 说明他用手触摸形状。']),
    project('制作一张学习方法卡。用英语写两种感官和相应的学习动作。','I use my eyes to read new words. I use my ears to listen to a story.','写出了两种感官','动作和感官对应','至少用一次 I use … to …')),
  unit('Unit 4 Healthy food', [['bread','面包'],['milk','牛奶'],['breakfast','早饭']],
    [silentE('h_m_','home','o-e','o-e 在 home 中表示 /oʊ/。'),silentE('n_s_','nose','o-e','读 nose 时 o-e 合起来表示 /oʊ/。')],
    [reply('Mia: What would you like? 你要米饭和豆角。','I’d like rice and beans, please.',['I don’t have a lunch box.','It’s breakfast time.'],'I’d like 加食物名称可以用来点餐。'),
      reply('你想给午餐加一种饮品。菜单有 water、rice、carrots。怎么说？','Water, please.',['Rice, please.','Carrots, please.'],'water 是饮品，rice 和 carrots 是食物。')],
    groupReading('The lunch tray has rice, beans and carrots. On the side there is an apple and a cup of water.',
      ['哪一项是午餐中的水果？','An apple',['Carrots','Water'],'apple 是水果，材料说它放在餐盘边。'],
      ['哪一项是饮品？','Water',['Rice','Beans'],'a cup of water 表示一杯水。']),
    project('设计一份英语午餐菜单，包括主食、其他菜品和饮品，并读一句点餐话。','Lunch: rice, chicken, carrots and water. I’d like rice and carrots, please.','有主食、菜品和饮品','单词和所写食物相符','用 I’d like … 说一句点餐话')),
  unit('Unit 5 Old toys', [['doll','玩偶'],['under','在下面'],['box','盒子']],
    [silentE('c_b_','cube','u-e','u-e 在 cube 中表示 /juː/。'),silentE('t_b_','tube','u-e','tube 的 u-e 在美式发音中常读 /uː/。')],
    [reply('你有一辆完好的旧玩具车，朋友想要一辆。怎么提议？','You can have my old toy car.',['My car is under the bed.','I need a new box.'],'You can have … 描述让朋友继续使用旧玩具的办法。'),
      reply('旧积木缺了一块，另外几块还完好。怎样再用？','We can use the blocks to make a tower.',['We must eat the blocks.','They are in the box.'],'use … to … 说明怎样重新利用积木。')], [],
    project('为一个完好的旧玩具制作英文交换标签，写名称、状态和你想换什么。','Toy: a blue kite. It still flies well. I’d like to swap it for a small ball.','玩具名称清楚','写了玩具目前的状态','写了想交换的物品')),
  unit('Unit 6 Numbers in life', [['twelve','十二'],['fifteen','十五'],['twenty','二十']],
    [wordSound('city','听 city，选择开头 c 的发音。','/s/',['/k/','/g/'],'city 的 c 在 i 前读 /s/，而 cat 的 c 读 /k/。'),
      wordSound('giant','听 giant，选择开头 g 的发音。','/dʒ/',['/g/','/s/'],'giant 的 g 读 /dʒ/，而 goat 的 g 读 /g/。')],
    [reply('摊位牌写着 15 yuan，客人问 How much is this bag?','It’s fifteen yuan.',['There are fifteen bags.','I am fifteen.'],'How much 问价格，本题用 yuan 表示金额。'),
      reply('箱子里有十二个桃子。你问朋友有多少个。','How many peaches are there?',['How much is a peach?','How old is the tree?'],'How many 问数量，后接复数 peaches。')],
    groupReading('Class stall: pencils — ¥2 each, 16 left. Notebooks — ¥5 each, 9 left. Rulers — ¥3 each, 12 left.',
      ['什么商品只剩 9 件？','Notebooks',['Pencils','Rulers'],'9 left 在 notebooks 那一行。'],
      ['一把尺子多少钱？','¥3',['¥12','¥5'],'rulers — ¥3 each 是单价，12 left 是剩余数量。']),
    project('为班级小摊写一张英文价目表，至少标两种商品和单价，并问一次价格。','Pencils: ¥2 each. Cards: ¥4 each. How much is one card?','至少写了两种商品','每行有单价','问句使用 How much')),
  revision('Revision','Jo: Hello, Rui. Where are you from? Rui: I’m from China. Jo: Would you like some fruit? Rui: Yes, please. May I have an apple?',[
    ['这段对话先询问了什么？','对方来自哪里',['对方想吃什么水果','对方有几个苹果'],'Jo 先说 Where are you from?'],
    ['随后 Rui 点了什么？','An apple',['A pear','A glass of milk'],'Rui 问 May I have an apple?'],
  ],groupReading('Rui brings a red bag. Jo has two apples. An old toy car on the chair belongs to Amy.',
    ['红色的包是谁带来的？','Rui',['Jo','Amy'],'文中开头说 Rui brings a red bag。'],
    ['椅子上的旧玩具车是谁的？','Amy',['Jo','Rui'],'belongs to Amy 表示属于 Amy。']),
  project('写一段新同学来访的对话。写见面问候、一个请求和礼貌回应。','Jo: Hello! Come in. Rui: Can I sit here, please? Jo: Sure. Rui: Thank you.','有开场问候','请求句包含 please','对方给出了贴合请求的回应')),
];

const gradeFourUpper = [
  unit('Unit 1 Helping at home', [['sweep','扫地'],['wash the dishes','洗碗'],['tidy','整理']],
    [wordSound('chair','听开头音，哪个字母组合表示 /tʃ/？','ch',['sh','th'],'chair 的 ch 发 /tʃ/。'),
      letterGap('chop','__op','ch',['sh','wh'],'chop 以 /tʃ/ 开头，拼作 ch。对比 shop 的 /ʃ/。')],
    [reply('Ben: Can you help me with the dishes? 你听到邀请后同意。','Sure. I can dry them.',['I like this plate.','No, they are on the table.'],'先用 Sure 回应，再说明能做的具体家务。'),
      reply('家里地板脏了。说一下你接下来要干什么。','I’ll sweep the floor.',['The floor is below us.','I can see a clean cup.'],'I’ll sweep the floor 说明接下来扫地。')],
    groupReading('Monday jobs: Ali sets the table. Mei washes the dishes. Ali dries them. Dad sweeps the floor after dinner.',
      ['谁在晚饭以后扫地？','Dad',['Ali','Mei'],'Dad sweeps the floor after dinner.'],
      ['Mei 洗完碗后，谁接着擦干？','Ali',['Mei','Dad'],'Ali dries them. 中 them 指碗。']),
    project('用英文写一张虚构家庭一周的轮值表。为周一和周二分配不同工作，再写一句帮忙的邀请。','Monday: Jo sweeps the floor. Tuesday: Kim washes the dishes. Can you help me on Tuesday?','有两个星期标签','每个标签有人员和工作','有一条请求帮忙的句子')),
  unit('Unit 2 My friends', [['kind','友善的'],['quiet','安静的'],['draw','画画']],
    [wordSound('kind','听元音，哪个词中间也有同样的 /aɪ/？','find',['friend','fun'],'kind 和 find 的元音都是 /aɪ/。'),
      wordSound('tall','听 tall，哪个词元音相同？','ball',['tell','bell'],'tall 和 ball 中的元音相同，tell 和 bell 含 /e/。')],
    [reply('Ari: We both like drawing. 想邀请他一起画画。','Let’s draw together.',['I only have a ruler.','We both go to school.'],'Let’s … together 可以邀请同伴一起做喜爱的活动。'),
      reply('同伴不会拼一个单词。怎样提出帮助？','I can help you spell it.',['You have a blue bag.','I can draw a tree.'],'spell 说明你给的是拼写帮助。')],
    groupReading('Kim is quiet and likes drawing. Ben is tall and likes football. When Kim cannot find a pen, Ben shares his.',
      ['哪个证据说明 Ben 乐于帮助 Kim？','He shares his pen.',['He is tall.','He likes football.'],'分享铅笔是帮助同伴的具体行动。'],
      ['谁喜欢画画？','Kim',['Ben','Neither friend'],'第一句说 Kim likes drawing。']),
    project('为想象中的朋友写两到三句介绍。加入一个特点、一个兴趣和一件你们一起做的事。','My friend is Sam. Sam is quiet and likes books. We read together after school.','描述了一个特点','说明一项兴趣','具体说出共同活动')),
  unit('Unit 3 Places we live in', [['library','图书馆'],['park','公园'],['next to','在旁边']],
    [letterGap('school','sch__l','oo',['ee','ea'],'school 中的 oo 表示 /uː/。'),
      letterGap('park','p__k','ar',['or','er'],'park 的 ar 在美式发音中常读 /ɑr/。')],
    [reply('从左到右是 park — library — school。怎样介绍 library 的位置？','The library is between the park and the school.',['The park is between the library and the school.','The school is across from the library.'],'between A and B 表示在两个参照物之间。'),
      reply('你家就在公园旁边。你怎么介绍？','My home is next to the park.',['My home is far from the park.','The park is inside my home.'],'next to 表示位置紧挨着。')], [],
    project('画一条虚构街道，标出至少三个地点。再在这里写两句英文方位说明。','The library is next to the park. The school is across from the library.','地图上至少有三个地点','用了两个方位短语','英语说明和所画地图相符')),
  unit('Unit 4 Helping in the community', [['worker','工作人员'],['carry','搬运'],['clean','清洁']],
    [letterGap('help','h_lp','e',['a','o'],'help 的短元音 /e/ 拼作 e。'),
      letterGap('clean','cl__n','ea',['ai','ow'],'clean 的 /iː/ 在这里拼作 ea。')],
    [reply('社区需要人搬书。你能帮忙搬两箱。怎样主动开口？','I can carry two boxes of books.',['I can draw two dogs.','The books are difficult.'],'can carry 表达能提供的具体帮助。'),
      reply('主持人问 Who can clean the room? 你愿意帮忙。','I can help clean the room.',['The room is next to the river.','I live near the room.'],'把自己愿意做的服务写进回应。')],
    groupReading('Community notice: Meet at the park at nine. Lily will pick up litter. Ben will carry the bags. Please bring gloves.',
      ['Ben 负责什么？','Carry the bags.',['Pick up litter.','Close the park.'],'Ben will carry the bags. 给出 Ben 的任务。'],
      ['参与者需要带什么？','Gloves',['Books','Cups'],'Please bring gloves. 说明要带手套。']),
    project('为一次社区服务写英语公告，写清活动、集合时间地点和参加者能做什么。','Park Clean-up. Meet at the park at 9:00. We will pick up litter. Please bring gloves.','活动和行动明确','有集合时间和地点','有一个需要准备的提醒')),
  unit('Unit 5 The weather and us', [['sunny','晴朗的'],['cloudy','多云的'],['rainy','下雨的']],
    [wordSound('rain','听 rain，哪个词的元音也读 /eɪ/？','train',['run','ring'],'rain 和 train 有相同的 /eɪ/ 元音。'),
      wordSound('cloud','听 cloud，哪个词的元音也读 /aʊ/？','loud',['cold','coat'],'cloud 和 loud 中的 ou 读 /aʊ/。')],
    [reply('今天下午下雨。大家原来打算在操场打球，你想提议改到室内。','It’s rainy. Let’s play inside.',['It’s sunny. Let’s play outside.','I have a yellow ruler.'],'先陈述天气，再提出匹配天气的活动。'),
      reply('今天晴朗但有风。邀请身边有风筝的同学一起玩。','It’s windy. Let’s fly a kite.',['It’s snowy. Let’s swim.','The shop is next to my home.'],'windy 与 fly a kite 在这个情景中相配。')],
    groupReading('Forecast: Thursday morning is sunny. Thursday afternoon has heavy rain. School note: The basketball court is open in dry weather. There is a book club indoors after lunch.',
      ['什么时候可以用露天球场？','Thursday morning',['Thursday afternoon','Neither time'],'早上晴朗，学校通知球场在干燥天气可用。'],
      ['下雨的下午可以改做什么？','Join the book club.',['Play on the outdoor court.','Fly a kite on the court.'],'书友会在午饭后于室内举行。']),
    project('写两句英语天气口播，用早晚时段、天气词和一条活动安排。','It’s sunny this morning. It will rain this afternoon, so take an umbrella.','包含一个时段和天气词','活动或准备建议和天气对应','两句话能连贯地读出')),
  unit('Unit 6 Changing for the seasons', [['spring','春天'],['jacket','夹克'],['winter','冬天']],
    [wordSound('coat','听 coat，哪个词也含 /oʊ/？','goat',['hat','hot'],'coat 与 goat 中的 oa 一般读 /oʊ/。'),
      wordSound('spring','听 spring，开头有哪些连续的辅音？','/spr/',['/str/','/sp/'],'spring 以 /spr/ 开头，r 音仍要读出。')],
    [reply('冬天风很冷，你想出门。哪句话说明合适的穿衣选择？','I wear a coat in winter.',['I wear shorts in the snow.','I put my coat in the lake.'],'wear a coat 是适合本情境的穿衣动作。'),
      reply('春天暖和，花儿开了。你常做什么户外活动？','I go for a walk in spring.',['I put on my gloves for a snowstorm.','I never go outside in spring.'],'用 in spring 加一项符合情景的活动。')],
    groupReading('In spring, flower buds open and Ada wears a light jacket. In winter, the pond freezes and she wears a thick coat.',
      ['哪一种变化发生在冬天？','The pond freezes.',['Flower buds open.','Ada wears a light jacket.'],'freezes 表示结冰，文中把它放在冬天。'],
      ['Ada 在两个季节的穿衣有什么不同？','春天穿薄夹克，冬天穿厚外套',['春天穿厚外套，冬天穿薄夹克','两个季节都穿短裤'],'light jacket 对应春天，thick coat 对应冬天。']),
    project('用英文做两季图册的文字标签，每个季节介绍天气、穿衣和一项活动。','Spring: It is warm. I wear a light jacket and walk in the park. Winter: It is cold. I wear a thick coat and play in the snow.','至少写两个季节','各有一件衣服或一种活动','季节、天气和选择相符')),
  revision('Revision Let’s help!','Mia: It will rain at ten. Ben: Mrs Lee has books outside. She needs help carrying them in. Mia: I can get a box. Ben: I can carry the books.',[
    ['谁需要帮助？','Mrs Lee',['Mia','Ben'],'Ben 说 Mrs Lee has books outside. She needs help.'],
    ['Mia 要做什么？','Get a box',['Carry the books','Open a window'],'Mia 说 I can get a box.'],
  ],groupReading('Class note: Rain starts at noon. Before lunch, bring the reading mats inside. After lunch, sort the books near the door.',
    ['午饭前应该做什么？','Bring the mats inside.',['Sort the books.','Put the mats outside.'],'Before lunch 后写了把垫子拿进来。'],
    ['为什么需要午饭前行动？','Rain starts at noon.',['The door will close at noon.','The mats are new.'],'首句提供中午要下雨的信息。']),
  project('拟定一份班级助人计划。写需要帮助的人、时间和两位角色的分工。','Help Mrs Lee before lunch. Aki will bring the boxes. Ben will carry the books.','写出谁需要帮助','安排了明确的时间','两位同学的动作不同')),
];

const gradeFourLower = [
  unit('Unit 1 Class rules', [['raise your hand','举手'],['quiet','安静'],['line up','排队']],
    [letterGap('sit','s_t','i',['a','e'],'规则 Sit down. 里的 sit 用 i 表示 /ɪ/。'),
      wordSound('line','听 Line up. 中的 line，哪个词元音相同？','fine',['fin','fun'],'line 和 fine 中的 i-e 一般读 /aɪ/。')],
    [reply('同学们常常在别人发言时抢着说话。哪项规则能改善？','Raise your hand and wait.',['Run around the room.','Open your lunch box.'],'举手并等待可以让大家依次说话。'),
      reply('老师问 Why do we walk in the classroom?','Because we want to keep everyone safe.',['Because the clock is blue.','Because we like tall trees.'],'because 后明确说明课堂步行与安全的联系。')],
    groupReading('Classroom signs: Please raise your hand. Do not run in the classroom. You may read quietly when you finish.',
      ['做完作业后可以做什么？','Read quietly.',['Run indoors.','Talk loudly.'],'You may read quietly when you finish. 写的是允许的行为。'],
      ['哪一条明确表示禁止？','Do not run in the classroom.',['Raise your hand.','Read quietly.'],'Do not 加动词构成禁止式。']),
    project('做一张英文规则卡，写一条请大家做的事、一条禁止规则和一个理由。','Raise your hand. Don’t run in the classroom. We want to keep everyone safe.','有一条肯定祈使句','有一条 Don’t 规则','都适合教室场景')),
  unit('Unit 2 Family rules', [['homework','家庭作业'],['share','分享'],['bedtime','上床时间']],
    [letterGap('share','sh__e','ar',['or','ur'],'share 的 ar 在这里发类似 air 的音。'),
      {kind:'input',prompt:'听家庭约定，补写空格中的英文词。',context:'Turn off the ______ before bed.',answers:['light'],listen:'Turn off the light before bed.',explanation:'light 意为灯。这条约定是睡前关灯。',...audio}],
    [reply('弟弟想用彩笔，你也需要。选一个能兼顾双方的约定。','You can use them now. Please put them back after drawing.',['You can keep all the pens forever.','We both need the same pen right now.'],'先说明允许使用，再说明归还条件。'),
      reply('家人想约定晚饭前完成作业，该怎么说？','Let’s finish our homework before dinner.',['Let’s start dinner at school.','Homework is on the shelf.'],'before dinner 给出了明确的时间界限。')],
    groupReading('Family A: Finish homework before dinner. Read after dinner. Family B: Finish homework after dinner. Turn off the TV at eight.',
      ['哪个家里要求饭前写完作业？','Family A',['Family B','Both families'],'Family A 写 before dinner。'],
      ['哪条规则只出现在 Family B？','Turn off the TV at eight.',['Read after dinner.','Finish homework before dinner.'],'关电视时间列在 Family B。']),
    project('写一份虚构的家庭公约。为一项作息或共用物品写一条许可和一条要求。','You can borrow the crayons. Put them back before dinner. Turn off the light at bedtime.','写清哪种行为被允许','使用明确的时间或条件','至少两条能执行的约定')),
  unit('Unit 3 Time for school', [['get up','起床'],['breakfast','早餐'],['half past','几点半']],
    [wordSound('It is half past seven.','听整句，选出表示七点半的短语。','half past seven',['half past eleven','seven past half'],'half past seven 是七点过半个小时，等于 7:30。'),
      wordSound('It is seven fifteen.','听七点十五的表达。分钟词 fifteen 的重音标记是哪一项？','fif-TEEN',['FIF-teen','FIF-ty'],'单独辨读时，fifteen 的主要重音在 -teen，fifty 在 fif-。')],
    [ordered('把学校日卡片按时间从早到晚排列。',['Get up at seven.','Eat breakfast at seven fifteen.','Get to school at eight.','Have lunch at twelve.'],'先比较小时，同一小时再比较分钟。'),
      reply('Mia 问 What time do you start school? 你的时刻表是 8:10。','I start school at eight ten.',['I start school at eight thirty.','I get up at eight ten.'],'选出 school 开始时刻和活动都准确的回答。')],
    groupReading('School timetable: Opening — 8:00. Art — 9:20. Lunch — 12:10. Reading club — 3:30 p.m.',
      ['美术课什么时候开始？','9:20',['8:00','12:10'],'Art 一行给出 9:20。'],
      ['什么活动在下午 3:30 开始？','Reading club',['Art','Lunch'],'p.m. 表示下午。Reading club 对应 3:30 p.m.。']), null),
  unit('Unit 4 Going shopping', [['size','尺码'],['shirt','衬衫'],['price','价格']],
    [letterGap('shirt','sh__t','ir',['ar','ou'],'shirt 中 ir 在美式发音里读带 r 的音。'),
      letterGap('shoe','sh__','oe',['ow','oa'],'shoe 末尾拼 oe，读作 /uː/。')],
    [reply('想买蓝色的中号衬衫，怎样问店员？','Do you have this shirt in blue, size M?',['Is this shoe an orange?','Do you have two green books?'],'颜色与尺码都说清楚，店员可以据此找商品。'),
      reply('商品牌写着 red socks, ¥12。怎样询问这双袜子的价格？','How much are these red socks?',['How old are these red socks?','How much is the white shirt?'],'成双的 socks 用 are these。How much 问价格。')],
    groupReading('Shop list: a blue shirt, size M, ¥42. Red socks, size S, ¥12. A blue hat, one size, ¥24.',
      ['清单中哪件蓝色物品的价格是 ¥24？','The hat',['The shirt','The socks'],'blue hat 一行给出了 ¥24。'],
      ['想买价格低于 ¥20 的物品，哪件合适？','Red socks',['A blue shirt','A blue hat'],'袜子 ¥12，另外两件分别为 ¥42、¥24。']),
    project('写一张英文小商店角色卡。列出两件商品和价格，再为顾客写一个问尺码或价格的问题。','Clerk: Blue hat, ¥24. Red socks, ¥12. Customer: How much are these red socks?','至少两种商品','价格分别注明','顾客的问题和所列商品对应')),
  unit('Unit 5 Farms and us', [['cow','奶牛'],['corn','玉米'],['collect eggs','捡鸡蛋']],
    [letterGap('goat','g__t','oa',['ai','ee'],'goat 的 oa 表示 /oʊ/。'),
      letterGap('sheep','sh__p','ee',['oa','ai'],'sheep 的 ee 表示 /iː/。')],
    [reply('远处的围栏中有三只山羊。你问同伴它们是什么。','What are those?',['What is this?','Where is my goat?'],'those 指远处的复数事物。'),
      reply('朋友指着一排玉米问 Are those carrots?','No, they’re corn plants.',['Yes, it is.','No, she’s a farmer.'],'用 they 回指多株作物。')],
    groupReading('At Green Farm, hens lay eggs. Cows give milk. In the field, farm workers pick corn.',
      ['牛的产品是什么？','Milk',['Eggs','Corn'],'Cows give milk. 将奶牛和牛奶配对。'],
      ['哪种食物来自田里的作物？','Corn',['Milk','Eggs'],'工人在田里采收玉米。']),
    project('给虚构农场地图写三个英语标签，分别标出动物、作物和一个参观者能观察的活动。','Hen house: hens and eggs. Field: corn. Barn: a worker feeds the cows.','标出了动物与作物','有一个现场活动','标签写的是可区分的位置')),
  unit('Unit 6 From farm to table', [['harvest','收获'],['truck','卡车'],['wash','清洗']],
    [letterGap('wash','wa__','sh',['ch','th'],'wash 的 sh 读 /ʃ/。'),
      letterGap('truck','tru__','ck',['ch','sh'],'truck 的词尾 ck 读 /k/。')],
    [ordered('按从田间到餐桌的顺序排列。',['First, pick the carrots.','Next, take them to the kitchen.','Then, wash and cook them.','Finally, serve them.'],'first → next → then → finally 对应采摘、运输、准备、端上桌。'),
      reply('玉米已经从农场送到厨房。做饭前下一步该怎么说？','Next, wash the corn.',['Finally, grow the corn on the plate.','First, eat it before cooking.'],'运到厨房后，在做饭前要进行清洗。')],
    groupReading('The farmer picks tomatoes in the morning. A truck takes them to the school kitchen. Jo washes the tomatoes before the cook makes soup.',
      ['清洗番茄之前，运输工具是什么？','A truck',['A boat','A train'],'A truck takes them to the school kitchen.'],
      ['哪一步发生在清洗之后？','The cook makes soup.',['The farmer picks tomatoes.','The truck arrives at school.'],'before the cook makes soup 表明煮汤在清洗以后。']),
    project('选一种食物，把从农场到餐桌分成三到四步，用顺序词写出流程。','First, pick the apples. Next, take them to the shop. Then, wash them. Finally, put them on the table.','有三步以上','步骤按实际顺序排列','用了 First、Next 或 Finally 等顺序词')),
  revision('Revision A great weekend plan','Nora: Let’s meet at the bus stop at nine on Saturday. We can go to the farm first. Ken: Then we can buy lunch at the market at twelve.',[
    ['他们星期六九点在哪里碰头？','At the bus stop',['At the market','At the farm'],'Nora 先说 meet at the bus stop at nine。'],
    ['去农场之后计划做什么？','Buy lunch at the market.',['Catch the first bus home.','Play in the school yard.'],'Ken 用 Then 引出市场午餐活动。'],
  ],groupReading('Saturday plan: 9:00, meet at the bus stop. 10:00, feed hens at the farm with a guide. 12:00, lunch at the market. 2:00, return home.',
    ['什么时候在导游陪同下喂鸡？','10:00',['9:00','12:00'],'10:00 行标注 feed hens at the farm。'],
    ['午餐地点是什么？','The market',['The bus stop','The farm'],'12:00 行写 lunch at the market。']),
  project('设计一个可执行的周末安排。列出集合时间、地点和两项先后活动。','Saturday, 9:00: meet at the station. First, visit the park. Then, have lunch at the market.','写清哪天几点集合','写出集合地点','用顺序词写了两项活动')),
];

const gradeFiveUpper = [
  unit('Unit 1 Different friends', [['outgoing','外向的'],['quiet','安静的'],['hobby','爱好']],
    [letterGap('rain','r__n','ai',['ay','ee'],'rain 的 ai 读 /eɪ/。'),letterGap('play','pl__','ay',['ai','ea'],'play 的 ay 读 /eɪ/，ay 常出现在词尾。')],
    [reply('Ella 喜欢读书，Sam 喜欢游泳。怎样清楚对比两人的爱好？','Ella likes reading, but Sam likes swimming.',['Ella and Sam both like swimming.','Sam is the same age as Ella.'],'but 连接两个不同的爱好。'),reply('两位朋友都爱音乐。哪句话准确？','They both like music.',['Only one of them likes music.','Neither friend likes music.'],'both 表示两人都。')],
    groupReading('Nina is quiet. She takes photos of birds. Bo talks to new people easily and plays the drums. Both of them like making things from paper.',
      ['哪一个人适合负责记录鸟类照片？','Nina',['Bo','Both friends'],'Nina takes photos of birds。'],['两人共有的爱好是什么？','Making things from paper',['Taking bird photos','Playing the drums'],'Both of them 表示后面的爱好两人都有。']),
    project('为采访一位虚构同伴写两个英语问题并记录一个回答。','What do you like doing? Are you quiet or outgoing? I like painting and I’m quiet.','一个问题问兴趣','一个问题问性格或特点','至少有一句贴合问题的回答')),
  unit('Unit 2 My feelings', [['worried','担心的'],['excited','兴奋的'],['feel','感到']],
    [letterGap('feel','f__l','ee',['ea','ai'],'feel 的长元音 /iː/ 拼 ee。'),letterGap('team','t__m（队）','ea',['ee','ai'],'team 表示队伍，ea 发 /iː/。')],
    [reply('Mia: I’m nervous because my talk starts soon. 选一句表示理解并提供帮助的话。','Take a breath. We can practise together.',['I’m glad your talk went well yesterday.','Your talk is a new bag.'],'回应她马上要上台的担忧，提出一起练习。'),reply('你刚收到盼望很久的消息。用 because 说明兴奋的原因。','I’m excited because I can join the school play.',['I’m excited, but the play is next week.','I’m tired because I lost my ruler.'],'because 连接情绪与让你兴奋的消息。')],
    groupReading('Pia looks at the stage and holds her notes tightly. She says, “I’m worried that I’ll forget my lines.” Her friend offers to practise with her.',
      ['Pia 感到怎样？','Worried',['Angry','Bored'],'Pia 说 I’m worried。'],['她为什么会这样？','She may forget her lines.',['She cannot find the stage.','Her friend will read a book.'],'that I’ll forget my lines 给出原因。']),
    project('给一个虚构故事人物写情绪卡，说明感受和具体原因，再设计一句友好的回应。','Jia feels sad because her model broke. Her friend says, “We can fix it together.”','说出情绪','用 because 写出原因','回应属于这个情景')),
  unit('Unit 3 Work and play', [['Monday','星期一'],['practise','练习'],['after school','放学后']],
    [letterGap('work','w__k','or',['ar','ee'],'work 中 or 在美式读音里类似 /ɝ/。'),letterGap('play','pl__','ay',['ee','ou'],'play 末尾的 ay 表示 /eɪ/。')],
    [reply('周二放学后先写作业，再练琴。如何描述？','I do my homework first, then practise piano.',['I practise piano before school each Tuesday.','I never do homework on Tuesday.'],'first 与 then 说明先后安排。'),reply('朋友问 What do you do on Fridays? 你的安排是下午打篮球。','I play basketball on Friday afternoons.',['I study maths on Monday mornings.','I have a new basketball.'],'回答同时提供活动和与问题匹配的日期。')],
    groupReading('Weekly planner: Monday — library after school. Wednesday — piano at 5:00. Friday — football at 4:30. Saturday — finish the science poster.',
      ['哪天放学后去图书馆？','Monday',['Wednesday','Friday'],'Monday 行写 library after school。'],['周五的计划是什么？','Football at 4:30',['Piano at 5:00','Finish the science poster'],'Friday 的活动和时间分别是 football、4:30。']),
    project('写一个三天的英语小计划，把学习任务和休闲活动安排开。','Monday: Read for twenty minutes. Wednesday: Practise the piano. Friday: Play football after school.','至少三天','既有学习也有休闲活动','至少一项注明什么时候做')),
  unit('Unit 4 Healthy habits', [['exercise','锻炼'],['brush your teeth','刷牙'],['sleep','睡觉']],
    [wordSound('brush your teeth','听短语，哪一组是这条习惯里的动作和对象？','brush / teeth',['your / brush','wash / hands'],'brush 是动作，teeth 是对象，读短语时它们承载主要信息。'),
      wordSound('Go to bed early.','听建议后，选出表达“早点睡”的关键词。','bed / early',['late / breakfast','school / early'],'bed 和 early 指向睡觉时间的建议。')],
    [reply('朋友晚上玩游戏到很晚，早上很困。给一个有关作息的建议。','Try going to bed earlier.',['Run faster at school.','Try skipping breakfast.'],'建议对准了问题中的睡得太晚。'),reply('朋友说一直坐着做手工，有些累。哪项建议与活动习惯有关？','Take a short break and walk around.',['Stay in the same chair all day.','Buy a bigger notebook.'],'短休息和适当走动与久坐的场景相关。')],
    groupReading('Mina brushes her teeth every morning and evening. She takes a walk on Monday, Wednesday and Friday. She goes to bed at nine on school nights.',
      ['Mina 一周走几次？','Three times a week',['Twice a week','Every day'],'Monday、Wednesday、Friday，共三次。'],['她每天早晚都做什么？','Brush her teeth.',['Walk to school.','Play football.'],'every morning and evening 修饰 brushes her teeth。']), null),
  unit('Unit 5 Food we eat', [['sweet','甜的'],['meal','一餐'],['vegetables','蔬菜']],
    [letterGap('bread','br__d','ea',['ee','ai'],'bread 的 ea 发 /e/，不像 team 中的 ea。'),letterGap('soup','s__p','ou',['oa','ow'],'soup 的 ou 在这里读 /uː/。')],
    [reply('你想吃面条，因为喜欢它的味道。如何说明？','I’d like noodles because I like the taste.',['I’d like water because it is a fruit.','I’d like bread because noodles are on the table.'],'点餐用 I’d like，because 说明理由。'),reply('菜单有 apple、noodles 和 bean soup。你想加一种水果。怎么说？','I’d like an apple with my meal.',['I’d like another bowl of soup.','I’d like water instead.'],'apple 是菜单里的水果。')],
    groupReading('Farm menu A: rice and carrot soup, ¥14. Menu B: noodles and greens, ¥16. Dessert: an apple, ¥3. Both meals come with water.',
      ['想选面条应选哪一份？','Menu B',['Menu A','The dessert'],'Menu B 写 noodles and greens。'],['两份套餐共有哪项？','Water',['Noodles','Carrot soup'],'Both meals come with water. 给出共同配项。']),
    project('为农场午餐写一份英文菜单。写主食、蔬菜或其他菜品、饮品，以及选择一道菜的理由。','Rice, tomato soup, cucumbers and water. I chose tomato soup because I like its taste.','至少三个餐食条目','用英语说出选择','用 because 写出理由')),
  unit('Unit 6 Nature and us', [['river','河流'],['forest','森林'],['path','小路']],
    [letterGap('stream','str__m','ea',['ai','oo'],'stream 的 ea 发 /iː/。'),letterGap('hill','h_ll','i',['e','a'],'hill 的元音 /ɪ/ 写成 i。')],
    [reply('湖边有步行道和观鸟点。你想推荐一项活动。','You can watch birds by the lake.',['You must move the lake.','You can swim inside a tree.'],'用 can 说明在这个自然场所可做什么。'),reply('林中有标志 Stay on the path. 如何提醒朋友？','We should walk on the marked path.',['Let’s walk over the young plants.','Let’s take the birds home.'],'选能遵守步道标志的建议。')],
    groupReading('Hill Park has a shaded forest path and a pond. Visitors can watch insects near the pond. Swimming is not allowed. At the hilltop, visitors can see the town.',
      ['在哪儿可以看到小镇？','At the hilltop',['In the pond','At the entrance'],'At the hilltop 后说明 can see the town。'],['哪项活动资料说不能做？','Swimming',['Watching insects','Walking on the path'],'Swimming is not allowed 表明禁止游泳。']),
    project('设计一张英文公园说明卡，写景物、一项可以做的活动和一条提醒。','There is a pond near the forest path. You can watch insects by the pond. Please stay on the path.','写明一种景物与位置','活动切合景物','包含提醒语')),
  revision('Revision New Year’s party','Nora: Our New Year party starts at three on Friday. Leo, please bring paper cups. Mei will bring the game cards. We will play our first game at half past three.',[
    ['谁带纸杯？','Leo',['Nora','Mei'],'please bring paper cups 前称呼 Leo。'],['第一场游戏几点开始？','3:30',['3:00','4:00'],'half past three 是三点半。'],
  ],groupReading('Party checklist: 2:30, Jo decorates the room. 3:00, Ada greets guests. 3:30, Ben leads games. Please ask Ada for water.',
    ['谁负责带领游戏？','Ben',['Jo','Ada'],'Ben leads games。'],['想找水应该问谁？','Ada',['Ben','Jo'],'最后一句说 Please ask Ada for water。']),
  project('写一份英语聚会准备方案。确定开始时间，列出两项物品或任务并分给不同的人。','The party starts at 3:00. Leo will bring cups. Mei will prepare two games.','有开始时间','至少两项不同准备内容','明确由谁负责每项')),
];

const gradeFiveLower = [
  unit('Unit 1 Following the rules', [['safety','安全'],['sign','标志'],['keep left','靠左走']],
    [wordSound('Stop at the red line. Wait for the teacher.','听两句告示，选择让停顿落在两条要求之间的读法。','Stop at the red line. / Wait for the teacher.',['Stop at / the red line. Wait for the teacher.','Stop at the red / line. Wait for / the teacher.'],'两条完整要求之间可以停顿。不要把 red line 或 wait for 随意拆开。'),
      wordSound('Please keep the door closed.','听规则，选出说明具体行动的两个词。','door / closed',['please / the','window / open'],'door 和 closed 说明要让什么保持什么状态。')],
    [reply('看见实验室门口写着 Wait for the teacher. 同伴问为什么要等。','We must wait because we need help with the equipment.',['We can use everything alone.','We must wait because the park is fun.'],'用 because 说明规则在这个场所的作用。'),
      reply('游泳池边很滑。哪句规则适合贴在池边？','Walk around the pool. Don’t run.',['Park your car next to the books.','Speak loudly on the bus.'],'步行规则与湿滑池边的安全有关。')],
    groupReading('Pool rules: Walk on the wet floor. A child must be with an adult. You may drink water outside the pool area.',
      ['如何在湿地面上行动？','Walk.',['Run.','Jump.'],'第一条要求 walk on the wet floor。'],['谁应和儿童同行？','An adult',['Any pet','A bus driver only'],'第二条说明必须有成年人同行。']),
    project('给图书馆、游泳池或公园做英语提示牌，写地点、应做或禁止的动作和原因。','Pool area: Walk, please. Don’t run on the wet floor. It is slippery.','地点明确','用规则句说明动作','原因和地点相符')),
  unit('Unit 2 Our community', [['station','车站'],['crossing','路口'],['turn left','左转']],
    [wordSound('turn left at the crossing','听路线指示，选择听到的转向。','turn left',['turn right','go straight'],'left 提供左转方向，at the crossing 提供位置。'),
      letterGap('station','s__tion','ta',['te','ti'],'station 前面的 sta 拼 s-t-a，带有 /eɪ/。')],
    [reply('你想知道附近邮局在哪儿，如何礼貌问路？','Excuse me. Where is the post office?',['Where do you buy your jacket?','How many people live here?'],'Excuse me 礼貌开启对话，Where is…? 问位置。'),
      reply('地图上，从车站沿路直行，到路口右转可到书店。怎么告诉游客？','Go straight and turn right at the crossing.',['Turn left twice before you leave the station.','The station is already behind the bookshop.'],'用 straight、right 和 crossing 表达路线。')],
    groupReading('Map guide: Start at the library. Go straight to the crossing. The bakery is on the left. Turn right and the bus station is next to the park.',
      ['到路口后左边是什么？','The bakery',['The bus station','The library'],'The bakery is on the left. 给出左侧地标。'],['哪个设施在公园旁边？','The bus station',['The crossing','The bakery'],'next to the park 修饰 the bus station。']),
    project('画一张虚构社区地图，再写三句英语导览，用两个方位词和一次转向。','The library is next to the park. From the library, go straight. Turn left at the crossing to get to the station.','有三个地点','出现两个方向或位置表达','句子与所画地图一致')),
  unit('Unit 3 Life in different seasons', [['March','三月'],['July','七月'],['snowy','下雪的']],
    [wordSound('July','听 July，选重读音节。大写表示重读。','ju-LY',['JU-ly','两节一样重'],'July 常在第二个音节重读：ju-LY。'),
      wordSound('September','听 September，选重读音节标记。','sep-TEM-ber',['SEP-tem-ber','sep-tem-BER'],'September 通常重读第二个音节 TEM。')],
    [reply('朋友问 Which season do you like best? 你喜欢秋天，因为天气凉爽。','I like autumn best because it is cool.',['I like winter best because autumn is hot.','I play football on Friday.'],'先回答季节，再给对应天气作为理由。'),
      reply('你们聊每年哪时候去看花。怎样问伙伴最喜欢哪个季节？','Which season do you like best?',['What time is dinner?','How many flowers are in the box?'],'Which season 问从几个季节中选哪一个。')],
    groupReading('Outdoor calendar: March — plant flowers. July — walk by the river. October — collect leaves. January — make snow art.',
      ['十月安排什么活动？','Collect leaves.',['Plant flowers.','Make snow art.'],'October 对应 collect leaves。'],['哪项活动安排在七月？','Walk by the river.',['Collect leaves.','Plant flowers.'],'July 是七月。']),
    project('设计一页英文活动年历，为至少两个季节指定月份和活动。','March, spring: plant flowers. July, summer: walk by the river. October, autumn: collect leaves.','写出了月份与对应季节','每行至少一个活动','活动与季节相符')),
  unit('Unit 4 My hometown', [['hometown','家乡'],['bridge','桥'],['local','当地的']],
    [wordSound('Our town is by the river. It has an old stone bridge.','听导览，选出按句意完整停顿的一项。','Our town is by the river. / It has an old stone bridge.',['Our town is by / the river. It has an old stone bridge.','Our town is by the river. It has / an old stone bridge.'],'可以在两句完整介绍之间停顿。by the river 应连成一个位置短语。'),
      letterGap('bridge','bri__e','dg',['ch','sh'],'bridge 中的 dg 和末尾 e 一起标记 /dʒ/。')],
    [reply('游客问你的家乡在哪里。材料说是河边的小镇。','My hometown is a small town by the river.',['My hometown is behind my pencil.','We get up at seven in my home.'],'用 by the river 说出家乡的位置。'),
      reply('家乡特色是早市场。如何介绍一个游客可以做的事？','You can try local food at the morning market.',['You can close every market in the town.','There is a bus with no wheels.'],'特色、场所和能做的事对应。')],
    groupReading('River Town is beside a wide river. It has an old stone bridge and a lively morning market. Visitors can walk the riverside path and taste local buns.',
      ['哪里能体现家乡的位置？','Beside a wide river.',['An old stone bridge.','Local buns.'],'第一句给出位置，旧桥是景物，包子是地方食物。'],['哪一项属于游人可以做的事？','Walk the riverside path.',['Move the stone bridge.','Build a new river.'],'最后一句列出游客可做的活动。']),
    project('用英语写一张简短家乡明信片，说明位置、一个特色和推荐的活动。','Greetings from River Town! It is beside a wide river. We have an old stone bridge. You can walk by the river and try our buns.','说明家乡位置','有一个有辨识度的特色','有一项来访者可以做的事')),
  unit('Unit 5 Travelling around', [['railway','铁路'],['by bus','乘公车'],['on foot','步行']],
    [wordSound('We can go on foot.','听整句，选听到的出行方式。','on foot',['by train','by boat'],'on foot 意为步行。读时 go 和 on 可以自然接上。'),
      wordSound('I get off at the next stop.','听表达“下车”的两个词。哪两个词的末尾辅音和起头元音可以自然衔接？','get → off',['next → stop','the → next'],'get 以 /t/ 结尾，off 以元音开头，跟读时可以试着把这两个词接起来。')],
    [reply('你想知道 Jo 怎样去公园。怎么问？','How do you get to the park?',['Where is your maths book?','How much is the park map?'],'How do you get to …? 问交通方式。'),
      reply('两条路线信息：公车 20 分钟，步行 35 分钟。你想推荐更快的路线。','Take the bus. It is fifteen minutes faster.',['Walk. It is twenty minutes faster.','The bus and walking take the same time.'],'35 − 20 = 15，公车快十五分钟。')],
    groupReading('Travel survey: Lin goes by bus on rainy days. Sam rides a bike. Noor walks because she lives near the school. Lin walks when it is sunny.',
      ['雨天 Lin 怎样上学？','By bus',['On foot','By bike'],'首句说 rainy days 时 by bus。'],['谁固定骑车？','Sam',['Lin','Noor'],'Sam rides a bike.']),
    project('设计一份英语交通小调查并记录两条虚构回答，再比较它们。','How do you go to school? Jo: by bus. Mai: on foot. Jo takes the bus, but Mai walks.','用了 How 询问交通方式','有两条记录','用一句英文比较两种方式')),
  unit('Unit 6 Making a travel plan', [['pack','打包'],['suitcase','旅行箱'],['museum','博物馆']],
    [wordSound('We are going to leave at seven on Saturday.','听计划，选择时间信息。','At seven on Saturday',['At eleven on Sunday','At seven on Sunday'],'at seven 给时刻，on Saturday 给日期。'),
      wordSound('Pack a map and a bottle of water.','听准备事项，选出需要带的两样东西。','A map and water',['A hat and juice','A suitcase and lunch'],'map 和 water 是要捕捉的关键词。')],
    [reply('你想知道朋友周六打算去哪里。用 going to 提问。','Where are you going to go on Saturday?',['What did you find yesterday?','Who goes home after school?'],'Where + be going to 问未来计划中的地点。'),
      reply('同行者问 What are we going to take? 计划上写 maps and water。','We’re going to take maps and water.',['We’re going to the museum at ten.','We can stay until next Sunday.'],'What are we going to take 问的是准备带什么。')], [],
    project('写一份两天旅行计划。每天标明目的地、时刻或交通、活动，再写准备物品。','Saturday: We are going to the park at nine by bus. Sunday: We are going to visit the museum. We will pack water and a map.','分开标明两天','有地点与活动','写明时间、交通或行李信息')),
  revision('Revision','Mia: Where are we going on Saturday? Ben: The science museum, by bus. Mia: What about Sunday? Ben: We’re going to the lake. Bring a map, please.',[
    ['周六去哪里？','The science museum',['The lake','The station'],'Ben 第一次回答的地点是 science museum。'],['周日有什么准备事项？','Bring a map.',['Buy fruit.','Ride to the museum.'],'最后一句是 Bring a map, please.'],
  ],groupReading('Trip plan: Saturday, 9:00 — meet at the bus stop; visit the science museum. Sunday, 10:00 — meet at the lake; walk on the marked path.',
    ['哪一项是星期日的活动？','Walk on the marked path.',['Visit the science museum.','Meet at the bus stop.'],'Sunday 条目最后有走步道的行动。'],['周六集合的地点与时间是哪一项？','Bus stop, 9:00',['Lake, 10:00','Museum, 9:00'],'分清集合地点与参访目的地。']),
  project('编一段出游对话，写出日期、路线和目的地的一条规则。','A: Where are we going on Sunday? B: To the lake. Take bus 6 from the station. A: Can I walk on the grass? B: Please stay on the path.','有日期与目的地','路线说明具体','有一条适用的规则')),
];

const gradeSixUpper = [
  unit('Unit 1 Amazing places', [['landmark','地标'],['mountain','山'],['waterfall','瀑布']],
    [wordSound('waterfall','听 waterfall。哪个标记表示主要重音在开头？','WA-ter-fall',['wa-TER-fall','wa-ter-FALL'],'waterfall 的主要重音在第一个音节。'),
      wordSound('The tower is by the lake. It has a viewing deck.','听说明，选择适合在两个完整意思之间停顿的标记。','The tower is by the lake. / It has a viewing deck.',['The tower is / by the lake. It has a viewing deck.','The tower is by the lake. It / has a viewing deck.'],'位置是一句，特色是另一句。按完整意思停顿更清楚。')],
    [reply('你想了解一座著名桥的特点。游客中心提供位置和高度。怎样提问？','What is special about this bridge?',['What time do you go to bed?','Where did I put my lunch?'],'What is special about …? 邀请对方说明地标的特色。'),
      reply('地标资料：Tower Hill 在湖畔，山顶能看很远。为游客介绍一下。','It is by the lake, and you can see the whole town from the top.',['It is in the lake, and you have to swim up it.','It was built next year and has no place.'],'把地标的位置与具体看点连起来。')],
    groupReading('Lake Tower stands near the east shore. Its viewing deck opens at nine. Visitors can see the old town and a waterfall from the deck.',
      ['Lake Tower 在湖的哪一边？','The east side',['The west side','The middle'],'near the east shore 表示靠近东岸。'],['从塔上可以看见什么？','The old town and a waterfall',['A new train station and a bridge','The inside of the tower only'],'最后一句给出两个能看到的景观。']),
    project('为一个地标写英文导览卡，写名称、位置和两个看点。可以使用虚构地标。','Lake Tower is on the east shore. From its deck you can see the old town and a waterfall. The deck opens at nine.','有名称和相对位置','有两个具体看点或一个看点加开放信息','句子能给参观者提供帮助')),
  unit('Unit 2 Getting together', [['invitation','邀请'],['host','主人'],['celebrate','庆祝']],
    [wordSound('Would you like to join us? Yes, I’d love to.','听邀请与回答，哪句是在接受邀请？','I’d love to.',['Would you like to join us?','I’m afraid I can’t.'],'前一句是礼貌疑问，后一句用 I’d love to 表示接受。'),
      wordSound('Can you come to our party?','听句末语调，结合句型判断这句话有什么功能。','发出邀请并等对方回答',['报告已经发生的事','给对方下一道命令'],'Can you come to …? 用来请对方确认能否参加。')],
    [reply('朋友邀请你周六去聚会。你愿意参加，怎样自然接受？','Yes, I’d love to. What time does it start?',['Thanks, but I can’t make it.','Yes, it started yesterday.'],'先接受，再问具体时刻。'),
      reply('你已经有安排，不能参加。选一个礼貌婉拒。','Thank you for inviting me, but I can’t come this time.',['No. Stop asking.','Yes, I’ll be there.'],'先表达感谢，再明确说明不能参加。')],
    groupReading('Mina’s invitation: Join us on Saturday at 3:00 at River Park. Mia will bring fruit. Bo will lead the games. Please tell Mina by Thursday if you can come.',
      ['活动在哪里举行？','River Park',['Mina’s home','The school library'],'地点紧接 on Saturday at 3:00。'],['最晚哪天把能否参加告诉 Mina？','Thursday',['Saturday','Sunday'],'最后一句明确写 by Thursday。']),
    project('拟定一张英语邀请单，包含活动、日期时间、地点和答复方法。','Join our reading party on Saturday at 3:00 in the library. Please tell Ada by Thursday if you can come.','交代是什么活动','时间和地点完整','读者知道怎样确认参加')),
  unit('Unit 3 Healthy life', [['tired','疲倦的'],['rest','休息'],['headache','头痛']],
    [wordSound('I feel tired after staying up late.','听句子，选表达不适的关键词。','tired',['staying','late'],'tired 表示疲倦，staying up late 是相关行为。'),
      wordSound('You can take a short rest.','听建议，选最能表达行动的两个词。','take / rest',['you / can','drink / cold'],'take a rest 表示休息。')],
    [reply('一个故事人物说 I feel tired because I went to bed late. 如何回应？','Try getting more sleep tonight.',['Skip sleep tonight too.','I can buy a new backpack.'],'这个回应针对作息。'),
      reply('你要用英文告诉老师你不舒服并请求短暂休息。','I don’t feel well. May I take a short break?',['I want to run faster. Please open the door.','I’m very hungry, but I have two rulers.'],'先描述状态，再礼貌提出休息请求。')],
    groupReading('School wellness note: Jo often feels tired after a late night. Jo plans to go to bed earlier. Ken forgets to bring water to football practice. Ken will put a water bottle by the door.',
      ['哪一项是 Jo 遇到的问题？','Feeling tired',['Forgetting to bring water','Walking too far'],'Jo often feels tired 是问题，earlier bedtime 是计划。'],['Ken 计划怎样提醒自己？','Put a water bottle by the door.',['Buy a ball every day.','Stay up later.'],'最后一句写 Ken 会把水瓶放门边。']),
    project('为学校生活写一份简短英语提醒卡。写一个虚构的作息问题与两条日常改进办法。','I feel tired after a late night. I can pack my bag earlier and go to bed at nine on school nights.','有一个具体到校园的习惯','描述了两项可以执行的办法','用英语把办法与习惯连起来')),
  unit('Unit 4 Managing money well', [['budget','预算'],['save','储蓄'],['spend','花费']],
    [wordSound('The notebook costs fifteen yuan.','听价格，选择金额。','¥15',['¥50','¥5'],'fifteen 是十五，fifty 是五十。'),
      wordSound('I saved sixty yuan last month.','听第二个金额，选择数字。','¥60',['¥16','¥6'],'sixty 是六十，sixteen 是十六。')],
    [reply('你有 ¥50，打算先存下 ¥20。一本书 ¥18，一件玩具 ¥16。怎样说明你的选择？','I can buy the book, but not both things.',['I can buy both and still save ¥20.','I have to spend all ¥50 now.'],'先留 ¥20，只可支出 ¥30。两件共 ¥34，超过可用金额。'),
      reply('同伴问 Why do you save part of your pocket money? 你想买下个月要用的画册。','I’m saving for an art book next month.',['I spend money on everything today.','I don’t know what money is for.'],'用 save for 加计划中的目标。')], [],
    project('做一份下月消费表，假设有 ¥60。用英语写两项开支、各自金额、存款金额以及理由。','Budget: ¥60. Notebook: ¥12. Art supplies: ¥18. Savings: ¥30. I’m saving for a class trip.','总预算与项目金额明确','开支和储蓄合计不超过 ¥60','写清储蓄的一个用途')),
  unit('Unit 5 Exploring space', [['planet','行星'],['moon','月亮'],['spacecraft','航天器']],
    [wordSound('What do we know about the moon?','听疑问句，哪个词点明问话的主题？','moon',['about','the'],'moon 是问话要了解的对象。'),
      wordSound('Why do scientists use telescopes?','听问题，选最主要的目标词。','telescopes',['why do','use do'],'telescopes 指这里用来观察的工具。')],
    [reply('同伴问 Why do some people use telescopes? 选一个符合实际的目的。','They use telescopes to see faraway objects more clearly.',['They use telescopes to make stars fly closer.','They use telescopes to give the moon light.'],'to see… 用于说明观察工具的用途。'),
      reply('Why do spacecraft carry cameras? 想说明记录太空景象的目的。','They carry cameras to take pictures in space.',['They carry cameras to turn planets into stars.','They carry cameras because cameras do not take pictures.'],'用 to take pictures 直接说出拍摄的目的。')],
    groupReading('The moon looks bright at night. It does not make its own light. We see it because sunlight reflects from its surface. A telescope can show some surface details more clearly.',
      ['月亮看起来亮的原因是什么？','Sunlight reflects from its surface.',['The moon makes sunlight.','A telescope shines on it.'],'because 从句说明真正的原因。'],['哪句话说明望远镜的用途？','It can show surface details more clearly.',['The moon does not make light.','The moon looks bright.'],'最后一句给出具体观察用途。']),
    project('写一张英文太空问答卡，提一个可回答的问题，说出一个事实并给出解释。','Why does the moon look bright? It reflects sunlight from its surface. It does not make its own light.','有一个清楚的英语问题','回答包含能说明问题的事实','解释理由与问题对应')),
  unit('Unit 6 Energy, nature and us', [['energy','能源'],['switch off','关掉'],['reuse','再利用']],
    [wordSound('When you leave the room, switch off the lights.','听整句。在哪处分成两个意思完整的小段最合适？','When you leave the room / switch off the lights.',['When you leave / the room switch / off the lights.','When / you leave the room switch off / the lights.'],'前一小段说时间条件，后一小段说动作。'),
      wordSound('Bring your own bag and use fewer plastic bags.','听句子，选出两项配合的行动短语。','Bring your own bag / use fewer plastic bags',['Bring your own / bag and use fewer / plastic bags','Use your lights / buy new bags every day'],'两组动词短语分别是一项行动，不拆开 plastic bags。')],
    [reply('使用一次性袋子的数量很大。怎样解释带自己的包有什么用？','We can reuse our bags, so we need fewer new ones.',['Reusable bags need to be thrown away after each trip.','We should turn on all the lights.'],'解释应把重复使用与减少新袋需求连起来。'),
      reply('教室最后一个人离开。用英文解释为什么关灯。','Turn off the lights to save energy.',['Keep all the lights on to save energy.','Open every window to save paper.'],'to save energy 给出关灯的目的。')],
    groupReading('The class puts a reuse box near the printer. Pupils write notes on the blank sides of old pages. After one week, the class uses fewer new sheets.',
      ['哪一项是学生采取的行动？','Write on the blank sides of old pages.',['Use fewer new sheets.','Wait for one week.'],'在用过的纸背面写字是行为。'],['一周后的直接结果是什么？','The class uses fewer new sheets.',['The printer moves upstairs.','The box becomes empty.'],'最后一句提供这个行为的结果。']),
    project('写一份英语节能倡议。针对学校中的一个具体区域，提出行动、说明缘由，并写出怎样观察效果。','Please switch off the lights when you leave the library. This saves energy. Check the lights after the last lesson each day.','行动指向明确地点','用英文说清作用','有一个可观察的做法')),
  revision('Revision Learning in museums','Guide: The space model is in Room Two. The fossil talk starts at eleven in Room One. You can draw old objects in Room Three after lunch.',[
    ['太空模型放在哪里？','Room Two',['Room One','Room Three'],'第一句说明空间模型在 Room Two。'],['十一点开始什么活动？','The fossil talk',['Draw old objects','Visit the space model'],'第二句说 The fossil talk starts at eleven。'],
  ],groupReading('Museum label: The first school radio in Lake Town. The town bought it in 1950. Teachers used it to play language recordings in class.',
    ['哪一条展签信息直接说明收音机的用途？','Teachers used it to play language recordings.',['The town bought it in 1950.','It was in Lake Town.'],'used it to… 说明用途，年份是时间。'],['小镇哪年买来它？','1950',['1905','1955'],'展签第二句给出购买年份。']),
  project('起草一页虚构博物馆参观手册，写两个展区，并给出一项活动的时间、地点和参观提醒。','Room 1: old tools. Room 2: the space model. Join a fossil talk in Room 1 at eleven. Please do not touch the displays.','有两个展区名称','活动的时间和地点清楚','提醒适合博物馆场景')),
];

const gradeSixLower = [
  unit('Unit 1 Happy together', [['camp','营地'],['language','语言'],['teamwork','团队合作']],
    [wordSound('Japanese','听语言名称。选主重音的标记。','Ja-pa-NESE',['JA-pa-nese','Ja-PA-nese'],'Japanese 的主要重音在最后一个音节。'),
      wordSound('together','听 together，哪个音节读得最重？','to-GETH-er',['TO-geth-er','to-geth-ER'],'together 一般重读第二个音节。')],
    [reply('营地搭帐篷时，你看懂了文字指示，Teo 看懂了图。哪句话讲清了合作？','I read the steps, and Teo showed me the pictures. We put up the tent together.',['I read the steps, and nobody helped.','We went home before we saw the tent.'],'回应写清各自做了什么和共同完成的事。'),
      reply('想分享第一次向新同伴学问候语的经历。哪句适合作为开头？','On the first day, Ana taught me how to say hello in Spanish.',['Next year, all languages will be the same.','Hello is the name of our tent.'],'交代时间、同伴和发生的交流。')],
    groupReading('At camp, Mei reads the game rules in English. Leo shows her how to tie a knot. Mei speaks Chinese, and Leo speaks Spanish. They use pictures and English to plan their game together.',
      ['Leo 具体帮助了 Mei 什么？','He showed her how to tie a knot.',['He read the English rules to her.','He took her pictures home.'],'Leo shows her how to tie a knot 描述了他贡献的技能。'],['两人使用什么一起制订游戏计划？','Pictures and English',['Chinese alone','Spanish alone'],'最后一句给出两人共用的两种沟通方式。']),
    project('为虚构营地伙伴写一张英文卡。介绍一个特长、会说的语言和你们合作的一件事。','This is Ana. She speaks Spanish and English. She is good at drawing. She drew a map, and I wrote the labels.','有名字和语言','写出一个特长','写明双方在合作中的行动')),
  unit('Unit 2 Our traditions', [['tradition','传统'],['festival','节日'],['lantern','灯笼']],
    [wordSound('At the Lantern Festival, we look at lanterns.','听介绍，选择按意群划分的一项。','At the Lantern Festival / we look at lanterns.',['At the Lantern / Festival we look / at lanterns.','At / the Lantern Festival we / look at lanterns.'],'完整节日名 Lantern Festival 应保持在同一个意群。'),
      wordSound('Before the festival, families get together.','听句子。在哪处分开时间短语和主要动作？','Before the festival / families get together.',['Before / the festival families get together.','Before the festival families get / together.'],'Before the festival 表示时间，families get together 说明行动。')],
    [reply('你介绍家乡的灯会，朋友问 What do people do? 资料写着：赏灯、猜灯谜。','People look at lanterns and solve riddles.',['It happens once a year.','My hometown is by a river.'],'What do people do? 问的是人们做的事情。'),
      reply('同伴介绍包饺子的习俗，你想接着问时间。','When do families make them?',['How high is the town bridge?','Where is your notebook?'],'When 开头，能接着了解这项习俗的时间。')],
    groupReading('Lantern Day in a story town takes place in late winter. Families walk past lanterns and share riddles in the evening. The new lights mark the end of the town’s winter celebrations.',
      ['什么时候看灯并猜谜？','In the evening',['Before sunrise','At lunch'],'第二句写 in the evening。'],['新灯对小镇意味着什么？','The end of the winter celebrations',['The start of the school day','A warning to stop making lanterns'],'最后一句给出灯的含义。']),
    project('写一张家乡或虚构小镇的节日说明卡。用英语写时间、活动和一个对当地人的意义。','Our town has a lantern evening in late winter. People look at lanterns and solve riddles. The lights mark the end of our winter celebrations.','有时节或日期','介绍当地实际会做什么','说清活动的一个含义')),
  unit('Unit 3 Then and now', [['in the past','过去'],['factory','工厂'],['change','变化']],
    [wordSound('The library was small then, but it is much bigger now.','听句子，选择最能标出今昔两边的两个词。','then / now',['the / it','but / is'],'then 指过去，now 指现在，是对比的时间线索。'),
      wordSound('There was a shop before. Now there is a library.','听描述，选出发生变化的两处地点。','shop / library',['school / factory','park / station'],'shop 是过去的地点，library 是现在的地点。')],
    [reply('材料：过去这一带只有一间小书屋，现在有一座大图书馆。怎样简述变化？','There was a small reading room then. There is a big library now.',['There is a small library now and there was a big one yesterday.','There were no buildings either then or now.'],'was 对应过去的位置，is 对应现在的位置。'),
      reply('老照片中的操场没有灯，现在有四盏灯。选择准确的描述。','There were no lights before. Now there are four lights.',['There are no lights now.','There were four lights before and there are none now.'],'用 no lights 和 four lights 说出两时点的差别。')],
    groupReading('Then: three small shops stood beside a bridge. People walked across it to reach the market. Now: two shops and a library stand there. The same bridge still connects the market and the street.',
      ['哪一项保留到了现在？','The same bridge',['All three shops','A library on both sides'],'The same bridge still connects… 中 still 表示仍然。'],['商店的数量有什么变化？','从三个变成两个',['从两个变成三个','一直是三个'],'Then 是 three shops；Now 是 two shops。']), null),
  unit('Unit 4 Great inventions', [['invention','发明'],['tool','工具'],['inventor','发明者']],
    [wordSound('invention','听 invention，选主重音标记。','in-VEN-tion',['IN-ven-tion','in-ven-TION'],'invention 的主要重音是第二个音节 VEN。'),
      wordSound('camera','听工具名，选择听到的词。','camera',['computer','compass'],'camera 指照相机，主要重音在开头。')],
    [reply('班级展签说一位同学在二月做了一台书本计数器。怎样问它什么时候做出来？','When was the book counter made?',['Where is the bus?','How many books do you read?'],'When was … made? 可询问制作时间。'),
      reply('介绍一件同学设计的尺子夹。它让尺子定在画纸上。怎么说它的主要用途？','It holds a ruler in place so we can draw a straight line.',['It keeps water cold for a week.','It tells us when class ends.'],'用途需要说明工具做什么，并和使用情境相符。')],
    groupReading('Student invention card: Lian built a book counter in February. She placed it beside the return box. It helps the class record how many books are returned each day.',
      ['发明者和制成时间是哪一项？','Lian, February',['Jo, January','Lian, May'],'第一句直接给出作者和时间。'],['这件发明用来做什么？','Record returned books.',['Repair torn books.','Tell what time the library closes.'],'最后一句说记录每天归还图书的数量。']),
    project('给一件你设想的发明写英文展签。写名称、发明者、完成时间和主要用途。','Book Counter. Inventor: Lian. Made in February. It records the books students return each day.','有名称和发明者','写明何时制成','用一句话说明用途')),
  revision('Revision Graduation week','Teacher: On Monday, Jo will set up the photo wall at nine in the hall. On Wednesday, Mei will lead the class games at ten in the yard. On Friday, Ben will collect our memory cards at two in the classroom.',[
    ['星期一谁布置照片墙？','Jo',['Mei','Ben'],'第一句给周一的负责人、地点和时间。'],['星期五的活动在哪里、几点？','Classroom, 2:00',['Hall, 9:00','Yard, 10:00'],'最后一句说 at two in the classroom。'],
  ],groupReading('Plan: Monday, make a photo wall. Wednesday, play class games. Friday, share memory cards. | Mei recalls: “We built the wall on Monday, but rain moved Wednesday’s games inside.”',
    ['计划和回忆里都提到了周一的什么活动？','Make a photo wall.',['Play games inside.','Share memory cards.'],'两段都记录了周一制作照片墙。'],['回忆补充了哪项变化？','Rain moved the games inside.',['The photo wall moved outside.','Friday’s activity changed to Monday.'],'回忆用了 but，后面说明下雨改变游戏地点。']),
  project('做一张英语毕业周计划与回顾卡。写一项未来安排，再设想活动结束后怎样回顾。','Plan: Jo will lead games in the hall at ten on Wednesday. Review: Jo led the games, and we played in teams.','计划有负责人、活动、时刻和地点','回顾写清实际做了什么','计划和回顾在时态或时间词上有区别')),
];

const chaptersByVolume = {
  '3上':gradeThreeUpper,'3下':gradeThreeLower,
  '4上':gradeFourUpper,'4下':gradeFourLower,
  '5上':gradeFiveUpper,'5下':gradeFiveLower,
  '6上':gradeSixUpper,'6下':gradeSixLower,
};

function rotateChoices(task,offset) {
  if (task.kind!=='choice' || !offset) return task;
  const shift=offset%task.options.length;
  const options=[...task.options.slice(shift),...task.options.slice(0,shift)];
  return {...task,options,answer:(task.answer+options.length-shift)%options.length};
}

export function buildEnglishActivity({point,lesson,unit:curriculumUnit,book,index}) {
  const volume=`${book.grade}${book.term}`;
  const chapter=chaptersByVolume[volume]?.find(record=>record.title===curriculumUnit.title);
  if (!chapter) throw new Error(`英语活动缺少单元：${volume} ${curriculumUnit.title}`);

  let tasks;
  switch (point.tool) {
    case '词汇与听写': tasks=chapter.words?.map(([word,meaning])=>spell(word,meaning)); break;
    case '自然拼读':
    case '英语语音练习': tasks=chapter.sound; break;
    case '英语阅读理解': tasks=chapter.reading; break;
    case '英语情景互动':
      tasks=/^Part C|读写与项目/.test(lesson.title) ? [chapter.project] : chapter.conversation;
      break;
  }
  if (!tasks?.length || tasks.some(task=>!task)) {
    throw new Error(`英语活动缺少内容：${volume} ${curriculumUnit.title} ${lesson.title} ${point.title}`);
  }
  return {
    title:point.title,
    description:`${curriculumUnit.title} · ${point.tool}`,
    tasks:tasks.map((task,offset)=>rotateChoices(task,(Number(index)||0)+offset+1)),
  };
}
