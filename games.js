/* ============================================================
   게임 목록 (이 파일만 고치면 포털이 바뀌어요)
   ------------------------------------------------------------
   ▶ 게임 추가: 아래 GAMES 안에 { ... }, 한 덩어리를 복사해서 붙여넣기
   ▶ 필드 설명
     title : 게임 이름
     sub   : 한 줄 설명 (없으면 "" 로 두기)
     tags  : 장르·키워드. 여러 개 가능. GENRES 에 있는 태그는 위쪽 탭에도 뜸
             예) tags: ["카드","보드게임","추리"]  → 카드 탭, 보드게임 탭 두 곳 모두에 나옴
     post  : 블로그 글 번호 (todaylunch.tistory.com/번호). 아직 안 올렸으면 0
     pop   : 블로그 조회수 누적값 (인기순 정렬에 사용). 인기글 캡처를 받을 때마다 기존 값에 더함
             · 마지막 반영: 2026-12-31 인기글 11개 캡처
     play  : 게임 iframe 주소 (GitHub Pages). 없으면 ""
     verify: 점수검증기 주소. 없으면 ""
     new   : true 면 NEW 표시
     soon  : true 면 "준비중" 표시 (post/play 를 채우면 soon 은 지우기)
   ▶ 주의: 각 줄 끝의 쉼표(,)와 따옴표(")를 지우지 마세요
   ============================================================ */

window.SITE = {
  title: "오늘의 점심 내기 ■ 브라우저, 계정에 기록 저장 ■ 일부 멀티플레이 가능",
  desc: "브라우저에서 바로 즐기는 웹게임 ■ 친구와 대전 ■ 계정에 데이터 저장 ■ 브라우저에 데이터 저장",
  blog: "https://todaylunch.tistory.com/",
  pages: "https://chillermaster.github.io/flashgame/"   // 게임 파일이 올라가는 주소
};

// 위쪽 탭 순서 (여기에 적은 태그만 탭으로 나와요)
window.GENRES = ["멀티","디펜스","슈팅","액션","퍼즐","카드","보드게임","전략","롤플레잉","일반","시뮬레이션"];

window.GAMES = [
  /* ---------- 블로그에 올라간 게임 (최신순) ---------- */
  { title:"대항해 해전 : 마지막 깃발", sub:"16세기 바다 위에서 펼쳐지는 함선 배틀로얄", tags:["슈팅","해전","배틀로얄","멀티"], post:44, pop:2, play:"last-flag.html", verify:"last-flag-verify.html", new:true },
  { title:"콜로세움 : 검투사들의 맹세", sub:"콜로세움에서 벌이는 검투사 결투", tags:["액션","대전","로마"], post:43, pop:3, play:"colosseum.html", verify:"colosseum-verify.html", new:true },
  { title:"푸르츠 벨 러쉬 : 같은 그림 5개 맞추기", sub:"5개의 과일을 맞춰라", tags:["카드","반응속도","4인","멀티"], post:41, pop:13, play:"fruit-bell-rush.html", verify:"fruit-bell-rush-verify.html", new:true },
  { title:"3D장기 : 초한쟁패", sub:"유방 vs 항우, 초한지 장기", tags:["퍼즐","보드게임","전략","장기","초한지","멀티"], post:40, pop:4, play:"chohan-janggi.html", verify:"chohan-janggi-verify.html", new:true },
  { title:"딥 마린 : 심해포격전", sub:"바다 속 포트리스 게임", tags:["슈팅","잠수함","멀티"], post:37, pop:3, play:"deep_marine.html", verify:"deep_marine_verify.html" },
  { title:"검 강화하기 : 어이쿠 손이 미끄러졌네", sub:"+100 강화에 도전하는 확률 게임", tags:["일반","성장","확률"], post:36, pop:3, play:"sword-enhance.html", verify:"sword-enhance-verify.html" },
  { title:"수호탑 사성결계 : 커넥트 4", sub:"커넥트4와 마법사의 돌", tags:["퍼즐","보드게임","전략","로웬","2인","멀티"], post:35, play:"rowen-tower.html", verify:"rowen-tower-verify.html" },
  { title:"로웬 포커 디펜스 : 운명패 방위전", sub:"패 조합으로 직업을 뽑는 포커 디펜스", tags:["디펜스","로웬"], post:34, play:"rowen-poker.html", verify:"rowen-poker-verify.html" },
  { title:"로웬 결계 방어전 : 뭉친 유닛 디펜스", sub:"좁은 우리에 몰려드는 유닛을 막아라", tags:["디펜스","로웬"], post:33, pop:2, play:"rowen-ward.html", verify:"rowen-ward-verify.html" },
  { title:"3D 판타지 체스 : 로웬 왕좌전", sub:"중세 판타지 체스. 국가전을 제대로 담았다", tags:["퍼즐","보드게임","전략","체스","로웬","멀티"], post:32, pop:6, play:"rowen-chess.html", verify:"rowen-chess-verify.html" },
  { title:"로웬 빙설전 : 스노우 크래프트", sub:"얼음 마법으로 벌이는 눈싸움 대전", tags:["액션","대전","로웬"], post:31, play:"rowen_snowcraft.html", verify:"rowen_snowcraft_verify.html" },
  { title:"3D 로웬 오셀로 : 로웬 마도 제국", sub:"마법사들이 지켜보는 3D 오셀로", tags:["퍼즐","보드게임","전략","오셀로","로웬","2인","멀티"], post:30, pop:6, play:"rowen-othello.html", verify:"rowen-othello-verify.html" },
  { title:"3D 고누 : 적을 가둬 승리하라", sub:"적이 움직이지 못하게 경로를 봉쇄하여 제압하는 전통 보드게임", tags:["퍼즐","보드게임","전략","고누","2인","멀티"], post:29, play:"gonu.html", verify:"gonu-verify.html" },
  { title:"용이 되고픈 뱀", sub:"어디까지 길어지는 거에요?", tags:["액션","생존"], post:28, play:"claude_snake.html", verify:"claude_snake_verify.html" },
  { title:"로웬 서바이버즈 : 30분 서바이벌", sub:"중세 판타지 뱀서라이크! 30분을 버티고 마왕을 무찌르자", tags:["디펜스","액션","생존","로웬"], post:27, pop:2, play:"rowen-survivors.html", verify:"rowen-survivors-verify.html" },
  { title:"로웬 방위전 : 3D 판타지 타워디펜스", sub:"성을 향해 쳐들어오는 악마들을 무찌르는 타워 디펜스", tags:["디펜스","로웬","중세판타지"], post:26, play:"rowen-bastion.html", verify:"rowen-bastion-verify.html" },
  { title:"화살비 3D", sub:"방해물 사이를 피해 달려가는 게임", tags:["액션","회피","3D"], post:25, play:"arrow_rain_3d.html", verify:"arrow_rain_3d_verify.html" },
  { title:"아르카나 서클 : 마법진 한 붓 그리기", sub:"마법진을 그려 몰려오는 악마를 막아라", tags:["퍼즐","마법진","중세판타지"], post:24, play:"arcana-circle.html", verify:"arcana-circle-verify.html" },
  { title:"룬헥스 원정기 : 3D 판타지 지뢰찾기", sub:"3D 중세 판타지 지뢰찾기", tags:["퍼즐","지뢰찾기","중세판타지"], post:23, pop:2, play:"runehex.html", verify:"runehex-verify.html" },
  { title:"아발론 브레이커 : 판타지 벽돌깨기", sub:"중세 판타지 벽돌깨기", tags:["슈팅","벽돌깨기","중세판타지"], post:22, play:"avalon-breaker.html", verify:"avalon-breaker-verifier.html" },
  { title:"열혈 월드 피구", sub:"\"볼이 내가 된다\" 대륙을 돌며 피구로 세계 제패", tags:["액션","스포츠","도트"], post:21, play:"world_dodge.html", verify:"world_dodge_verify.html" },
  { title:"블리츠 아레나 : 건슈팅 서바이벌", sub:"제한된 시간 내에 적을 쓸어담는 건슈팅 서바이벌", tags:["슈팅","서바이벌"], post:20, pop:2, play:"blitz_arena.html", verify:"blitz_arena_verify.html" },
  { title:"몽글팝 3D : 떨어지는 동물끼리 짝을 맞추는 게임", sub:"같은 동물끼리 뭉치고 pop pop!", tags:["퍼즐","연쇄","동물","멀티"], post:19, pop:2, play:"mongle_pop.html", verify:"mongle_pop_verify.html" },
  { title:"환무(幻武)", sub:"무한 콤보로 이어지는 액션게임", tags:["액션","콤보"], post:18, play:"hwanmu.html", verify:"hwanmu_verify.html" },
  { title:"길 건너 마왕성", sub:"마왕을 무찌르는 여정을 떠나보자", tags:["액션","중세판타지"], post:17, play:"kingdom_crossing.html", verify:"kingdom_crossing_verify.html" },
  { title:"아발론 스트라이커", sub:"횡스크롤 비행슈팅액션게임", tags:["슈팅","도트","중세판타지"], post:15, play:"avalon-striker.html", verify:"avalon-striker-verifier.html" },
  { title:"성운 핀볼 (Nebula Pinball)", sub:"우주 기믹이 가득한 3D 핀볼", tags:["슈팅","핀볼","3D"], post:14, pop:1, play:"nebula_pinball.html", verify:"" },
  { title:"석양의 총잡이", sub:"당신의 동체시력은 CPU를 이길 수 있을까", tags:["슈팅","반응속도","멀티"], post:13, play:"sunset_gunslinger_v4.html", verify:"sunset_gunslinger_verify.html" },
  { title:"월드아쿠아 : 이 시대의 낚시왕 (저장가능)", sub:"배를 타고 낚시하고 세계로 나아가자", tags:["롤플레잉","낚시","성장","3D","시뮬레이션"], post:12, pop:2, play:"WorldAqua_Integrated_v1.7.html", verify:"WorldAqua_Integrated_v1.7-verify.html" },
  { title:"큐브팝", sub:"같은 색상의 블럭을 한 번에 많이 터뜨리는 게임", tags:["퍼즐"], post:10, pop:5, play:"cube_pop.html", verify:"cube_pop_verify.html" },
  { title:"창공의 기사단", sub:"종스크롤 슈팅게임", tags:["슈팅","종스크롤"], post:8, pop:1, play:"aether-wings-game.html", verify:"aether-wings-verifier.html" },
  { title:"흔들흔들 균형왕", sub:"균형을 잡아라 (Balance Game)", tags:["액션"], post:4, play:"balance-game.html", verify:"" },
  { title:"화살피하기", sub:"징집병으로 시작하여 성벽의 전설까지", tags:["액션","회피"], post:3, pop:2, play:"arrow_rain.html", verify:"arrow_rain_verify.html" },
  { title:"폰에서 왕까지 (2048)", sub:"견습기사에서 왕까지", tags:["퍼즐","2048"], post:1, pop:10, play:"royal_merge.html", verify:"royal_merge_verify.html" },

  /* ---------- 아직 블로그에 안 올린 게임 (post:0) ---------- */
  { title:"사보타지 : 황금 갱도", sub:"광부와 배신자가 섞여 황금을 캐는 갱도 게임", tags:["카드","보드게임","추리","멀티"], post:51, play:"gold-tunnel.html", verify:"gold-tunnel-verify.html" },
   { title:"로웬 달무티 : 맹약의 서열전", sub:"8인 서열 카드게임", tags:["카드","전략","로웬","멀티"], post:50, play:"rowen-dalmuti.html", verify:"rowen-dalmuti-verify.html" },
  { title:"로웬 프리셀 : 52인 서열정리", sub:"52장 모두 도트 초상화로 그린 프리셀", tags:["카드","퍼즐","로웬"], post:49, pop:11, play:"rowen-freecell.html", verify:"rowen-freecell-verify.html" },
 { title:"마피아 : 모닥불 재판", sub:"11인 직업 랜덤 마피아 추리 게임", tags:["전략","보드게임","추리","멀티"], post:55, pop:1, play:"mafia-campfire.html", verify:"mafia-campfire-verify.html" },
  { title:"아이언 레이스 :철인 3종 경기", sub:"수영·자전거·달리기를 좌우 번갈아 눌러 달리는 8인 레이스", tags:["액션","대전","레이스","멀티"], post:46, play:"iron-triathlon.html", verify:"iron-triathlon-verify.html" },
  { title:"미끼를 조심해", sub:"미끼를 피해 물고기를 먹고 자라는 생존 게임", tags:["액션","생존","3D"], post:47, pop:1, play:"bait-dodger.html", verify:"bait-dodger-verify.html" },
  { title:"정화의 플라스크", sub:"로웬 마나 정화전 · VS AI", tags:["퍼즐","전략","로웬","멀티"], post:52, pop:1, play:"rowen-flask.html", verify:"rowen-flask-verify.html" },
  { title:"로웬 : 황혼의 가면 : 가면 뒤에 숨은 적을 찾아라", sub:"해와 달의 맹약이 깨진 밤, 국왕의 연회장에서", tags:["카드","보드게임","추리","로웬","멀티"], post:56, pop:7, play:"rowen-masks.html", verify:"rowen-masks-verify.html" },
  { title:"맹약의 깃발 : 오토배틀 시뮬레이터", sub:"로웬 용병단 오토배틀 토너먼트", tags:["전략","오토배틀","로웬"], post:53, play:"rowen-mercenary.html", verify:"rowen-mercenary-verify.html" },
  { title:"제국의 금괴 : 금괴 돌리기", sub:"음악이 멈추면 금괴를 쥔 갱단이 끌려간다", tags:["액션","서부","12인","멀티"], post:54, pop:1, play:"imperial-gold.html", verify:"imperial-gold-verify.html" },
  { title:"마녀솥 회합 : 스프 속 첩자", sub:"8~12인 마녀 솥에 숨은 첩자를 찾아라", tags:["카드","보드게임","추리","멀티"], post:57, play:"witch-cauldron.html", verify:"witch-cauldron-verify.html", new:true },
  { title:"마법사 도서관 정리", sub:"흩어진 마도서를 먼저 정리하는 VS AI 퍼즐", tags:["퍼즐","전략","로웬","멀티"], post:58, play:"rowen-library.html", verify:"rowen-library-verify.html", new:true },
  { title:"룬 봉인 해독전", sub:"숫자야구로 붙는 VS AI 두뇌 결투 · 디버프 난이도", tags:["퍼즐","전략","두뇌","멀티"], post:59, pop:3, play:"rune-cipher-duel.html", verify:"rune-cipher-duel-verify.html", new:true },
  { title:"로웬 서바이버즈 VS : 균열 대전", sub:"AI와 각자의 결계에서 버티며 서로에게 정예 마물을 풀어라", tags:["액션","생존","대전","로웬","멀티"], post:60, pop:1, play:"rowen-survivors-vs.html", verify:"rowen-survivors-vs-verify.html", new:true },
  { title:"전선 돌파 : 심장석 공방전", sub:"적 심장석을 부수는 3D 부대 공방전 · VS AI", tags:["전략","디펜스","3D"], post:61, pop:2, play:"frontline-siege.html", verify:"frontline-siege-verify.html", new:true },
  { title:"전선 돌파 : 최전선", sub:"심장석 공방전 한가운데, 1인칭 병사·지휘관이 되어 싸운다", tags:["액션","1인칭","3D"], post:0, play:"frontline-fps.html", verify:"frontline-fps-verify.html", new:true },
  { title:"폭탄피하기 BEAT", sub:"비트에 맞춰 터지는 폭탄 사이, 좁은 외길을 돌파하는 리듬 회피", tags:["액션","리듬","회피"], post:62, pop:1, play:"beat-bomb.html", verify:"beat-bomb-verify.html", new:true },
  { title:"혈압 마라톤 1000", sub:"모서리마다 유닛이 랜덤으로 바뀌는 1000바퀴 레이스 · 10~12인", tags:["액션","대전","레이스","12인","멀티"], post:63, pop:2, play:"bp-marathon.html", verify:"bp-marathon-verify.html", new:true },
  { title:"로웬 업RPG : 첨탑으로 가는 길", sub:"마을에서 강해지고 열 개의 땅과 지하 던전을 건너 검은 첨탑의 군주를 쓰러뜨리는 업RPG · 하이폴리곤 그래픽으로 새 단장", tags:["롤플레잉","성장","로웬","3D","던전"], post:64, pop:1, play:"rowen-uprpg.html", verify:"rowen-uprpg-verify.html", new:true },
  { title:"바리공주 : 저승길 아홉 해", sub:"물 삼 년·불 삼 년·나무 삼 년, 약수를 품고 70초 안에 이승으로 달려라 · 디버프 10종", tags:["액션","신화","한국","미니게임"], post:65, pop:2, play:"bari-gongju.html", verify:"bari-gongju-verify.html", new:true },
  { title:"공성 연대기 : 쌍방 공성전", sub:"고대 발리스타부터 근대 전차까지, AI와 번갈아 쏘고 짓고 무너뜨리는 4스테이지 물리 공성전 · 디버프 18종", tags:["전략","슈팅","대전","물리","멀티"], post:66, play:"siege-chronicle.html", verify:"siege-chronicle-verify.html", new:true },
  { title:"시지프스의 바위 : 끝없는 등정", sub:"바위를 산꼭대기까지 밀어 올려라. 떨어지면 웃으며 다시 · 물리 등정 · 디버프 8종", tags:["액션","신화","그리스","미니게임","물리"], post:67, play:"myth-sisyphus.html", verify:"myth-sisyphus-verify.html", new:true },
  { title:"판도라의 상자 : 쏟아지는 운명", sub:"상자에서 쏟아지는 좋은 것·나쁜 것을 박자에 맞춰 붙잡아 세상의 운명을 바꿔라 · 6곡 · 엔딩 5종 · 디버프 8종", tags:["액션","리듬","신화","그리스","미니게임"], post:68, pop:1, play:"myth-pandora.html", verify:"myth-pandora-verify.html", new:true },
  { title:"토르의 망치 : 로키를 잡아라", sub:"굴마다 튀어나오는 로키를 묠니르로 내려쳐라! 신을 치면 신마다 다른 벌 · 난이도 4단계 · 디버프 9종", tags:["액션","신화","북유럽","미니게임"], post:69, play:"myth-mjolnir.html", verify:"myth-mjolnir-verify.html", new:true },
  { title:"황야의 모노레일 : 마지막 철로", sub:"〈더 지니어스〉 데스매치 「모노레일」을 서부 3D로! AI와 번갈아 철로를 깔고, 끊긴 길엔 「불가능!」을 외쳐라 · 난이도 4단계 · 디버프 6종", tags:["퍼즐","보드게임","전략","두뇌","지니어스","서부","멀티"], post:71, play:"frontier-monorail.html", verify:"frontier-monorail-verify.html", new:true },
  { title:"코드 퀘스트 : 비트의 원정", sub:"명령 블럭을 쌓아 로봇 비트를 깃발까지! 순서·반복·조건으로 익히는 코딩 퍼즐 · 랜덤 맵 · 난이도 4단계", tags:["퍼즐","교육","코딩","3D","시뮬레이션"], post:70, play:"code-quest.html", verify:"code-quest-verify.html", new:true },
  { title:"맹약의 세 박자 : 로웬 박자 결투", sub:"종이 울리면 1·2·3 박에 맞춰 공격·방어·스매시! 상대의 수를 읽는 가위바위보 박자 결투 · 6결사 · 난이도 3단계", tags:["액션","카드","리듬","대전","로웬","3D","멀티"], post:72, play:"rowen-three-beats.html", verify:"rowen-three-beats-verify.html", new:true },
  { title:"맹약의 진격 : 로웬 알까기 전쟁", sub:"장기 배치 16기를 튕겨 균열 고원 밖으로! 쐐기 돌격 스쿼드 · 등급과 상성 · 오르막·내리막 물리 · 국가별 원정 VS AI", tags:["전략","보드게임","알까기","물리","로웬","3D","멀티"], post:73, pop:3, play:"rowen-flick-war.html", verify:"rowen-flick-war-verify.html", new:true },
  { title:"오거(五炬) : 봉화 오목", sub:"봉수대 다섯을 한 줄로 세워 목멱산에 접전을 알려라! 조선 봉수 5거 3D 오목 · 낮과 밤 · 안개와 치고 · 렌주룰 · 다섯 봉수로 난이도 5단계", tags:["보드게임","전략","두뇌","오목","역사","조선","3D","멀티"], post:74, play:"ogeo-gomoku.html", verify:"ogeo-gomoku-verify.html", new:true },
  { title:"달항아리 만들기 : 한국사 유물 합치기", sub:"총통으로 쏘아 같은 유물을 합쳐라! 주먹도끼에서 달항아리까지 10단계 · 명중·벽 명중 배율 · 발굴 열풍 · 탄약 80발", tags:["퍼즐","슈팅","합치기","물리","역사"], post:75, play:"dal-hangari.html", verify:"dal-hangari-verify.html", new:true },
  { title:"별파편 원정대 : 로웬 윷놀이", sub:"물리엔진으로 던지는 윷! 원정대 4명을 맹약의 제단으로 · 면마다 다른 3D 윷판 5곳 · 균열·역참·결계석 · 스킬 카드 6종 · 4인 원정 VS AI", tags:["보드게임","전략","윷놀이","물리","로웬","3D","멀티"], post:76, play:"star-shard-yut.html", verify:"star-shard-yut-verify.html", new:true },
  { title:"겨울 붕어빵 타이쿤", sub:"포장마차에서 붕어빵 카페까지! 반죽·붓기·뒤집기·꺼내기·포장 5공정 2D 도트 타이쿤 · 28일 겨울 시즌 · 음료 라인 · 세이브 슬롯 5개", tags:["일반","타이쿤","경영","도트","시뮬레이션"], post:77, play:"bungeo-tycoon.html", verify:"bungeo-tycoon-verify.html", new:true },
  { title:"헥스 점령전 : 15대 라이벌전", sub:"옆 칸엔 복제, 두 칸은 도약! 착지하면 붙은 적이 전부 내 편으로 · 캔디왕국부터 알렉산드로스 vs 한니발까지 15개 테마 · 스킬 5종 · 디버프 6종", tags:["전략","보드게임","두뇌","헥사곤","역사","도트","멀티"], post:78, play:"hex-flip.html", verify:"hex-flip-verify.html", new:true },
  { title:"패왕의 협로 : 포커 협곡 물량전", sub:"7장 중 5장으로 족보를 맞춰 군대를 소집하라! 테르모필레부터 이치까지 실제 전장 10곳 · 1장 교환 · 병과 상성 · 끊임없이 몰려오는 대군 · 2D 도트 물량전", tags:["디펜스","카드","전략","포커","역사","도트"], post:81, play:"poker-pass.html", verify:"poker-pass-verify.html", new:true },
  { title:"중세 살아남기 : 시민에서 왕까지", sub:"농사·대장간·사냥·낚시·양조·재봉·여관까지 직업 10가지 중세판 생활 타이쿤! 징집과 약탈을 버티고 시민에서 왕으로 · 3년 84일 · 엔딩 25가지 · 저장 슬롯 3개", tags:["롤플레잉","일반","타이쿤","농사","생존","중세","도트","시뮬레이션"], post:82, play:"medieval-life.html", verify:"medieval-life-verify.html", new:true },
  { title:"맹약의 결계판 2048 : 로웬 원정 디펜스", sub:"같은 숫자 수호자를 밀어 합쳐라! 2048 × 디펜스 · 결계를 빙글빙글 도는 마물 · 6결사 48인 각성 · 50스테이지 보스 10 · 강화석·별의 파편·저주석 · 3배속", tags:["디펜스","퍼즐","2048","합치기","로웬","3D"], post:83, play:"rowen-2048.html", verify:"rowen-2048-verify.html", new:true },
  { title:"최후의 파수 : 잿불", sub:"세상에 마지막 남은 인간의 다섯 밤! 베어도 베어도 몰려오는 2D 도트 핵앤슬래시 디펜스 · 검사·궁수·마법사·기병·도적 5직업 · 기술 56종 · 고증 유물 138종 · 디버프 30종 · 최종보스 아바돈", tags:["액션","디펜스","롤플레잉","생존","고딕","도트"], post:84, play:"last-vigil.html", verify:"last-vigil-verify.html", new:true },
  { title:"저승차사 키우기", sub:"원혼을 수습하며 십대왕의 시험을 넘어라! 끝없는 2D 도트 방치형 RPG · 차사단 12명 오토배틀 · 10관문마다 대왕 · 막히면 환생해 전생을 쌓고 · 환생해도 남는 신물 12종", tags:["롤플레잉","일반","방치형","키우기","환생","신화","도트"], post:85, play:"chasa-raise.html", verify:"chasa-raise-verify.html", new:true },
  { title:"해무도 : 마지막 신호", sub:"안개 낀 섬에 갇힌 최대 100명, 마지막 한 사람만 배에 오른다! 폴더폰 화면으로 즐기는 2D 도트 턴제 배틀로얄 · 바뀌는 제한구역 · 움직이는 섬 · 직업 6종 · 결말 6가지", tags:["전략","롤플레잉","생존","배틀로얄","스토리","도트"], post:86, play:"haemudo.html", verify:"haemudo-verify.html", new:true },
  { title:"대항해 견문록 : 빈 지도를 채우는 항해", sub:"1480년, 새하얀 지도책을 들고 떠나는 2D 도트 대항해 RPG! 실제 지형 세계지도 · 항구 81곳 · 유적 65곳 · 괴물 40종 · 놀다 보면 익는 지리와 역사 · 끝없이 이어하기", tags:["롤플레잉","액션","탐험","항해","역사","지리","도트","시뮬레이션"], post:88, pop:2, play:"voyage-atlas.html", verify:"voyage-atlas-verify.html", new:true },
  { title:"직장인 타이쿤 : 인턴에서 사장까지", sub:"복사 심부름부터 사장실까지! 부탁·개인·팀·사내 프로젝트·거래처 협상·해외 출장으로 승진하는 2D 도트 회사 생활 타이쿤 · 직급 8단계 · 출장 도시 6곳 · 결말 5가지 · 저장 슬롯 3개", tags:["일반","타이쿤","경영","직장인","도트","시뮬레이션"], post:87, play:"office-tycoon.html", verify:"office-tycoon-verify.html", new:true },
  { title:"등불 군주 : 여섯 군세 오토체스", sub:"여섯 진영의 병사를 모아 마지막 등불을 지켜라! 정통 오토체스 룰의 3D 디오라마 8인 생존전 · 기물 36종 · 진영·직업 시너지 12종 · 3개 모아 ★ 합성 · 유물 10종 · 난이도 4단계 · 친구와 최대 8인", tags:["멀티","전략","오토체스","판타지","8인","3D"], post:89, play:"lantern-lords.html", verify:"lantern-lords-verify.html", new:true },
  { title:"강강술래 : 얽히고설키고", sub:"손잡은 줄을 늘려 서로 꿰고 감아라! 보름달 마당에서 펼치는 3분 줄 싸움 · 청어엮기로 탈출 · 덕석말이로 가두기 · 꼬리따기 · 마당 3곳 · 친구와 최대 4인", tags:["멀티","액션","전략","4인","뱀게임","민속놀이","3D"], post:90, pop:1, play:"ganggang-tangle.html", verify:"ganggang-tangle-verify.html", new:true },
  { title:"벌거벗은 임금님 : 왕실 재단사", sub:"변덕쟁이 임금님의 옷을 지어 바쳐라! 늦으면 형장의 이슬 · 르네상스부터 혁명 뒤까지 5막 · 마름질·박음질·주름·자수 손놀림 · 고증 살린 복식 도감 49장 · 결말 10가지 · 저장 슬롯 3개", tags:["일반","타이쿤","옷입히기","역사","복식","도트","시뮬레이션"], post:91, play:"naked-king-tailor.html", verify:"naked-king-tailor-verify.html", new:true },
  { title:"허생전 : 땡전 한 푼까지", sub:"칠 년째 글만 읽던 허생, 나라빚 50만 냥 1푼을 갚으러 나서다! 팔도 장사와 매점매석 · 속마음을 읽고 구슬리는 설득 승부 · 조선 12고을과 먼바다 · 재난 10가지 · 사건 31가지 · 저장 슬롯 3개", tags:["롤플레잉","일반","타이쿤","장사","역사","조선","고전소설","시뮬레이션"], post:92, play:"heosaeng-jeon.html", verify:"heosaeng-jeon-verify.html", new:true },
  { title:"연쇄의 첨탑 : 로웬 검은 첨탑 등반", sub:"디버프를 겹쳐 터뜨리고 연쇄로 이어라! 가장 빠른 조합을 찾는 30층 탑 오르기 로그라이크 · 주문 36종 중 5개 · 유물 24종 · 반응 36종 · 저주 계약 10종 · 우두머리 10 · 같은 탑 번호로 기록 대결", tags:["전략","롤플레잉","로그라이크","탑오르기","디버프","로웬","3D"], post:93, pop:1, play:"rowen-spire.html", verify:"rowen-spire-verify.html", new:true },
  { title:"꽃과 창 : 왕립 마창대회", sub:"가위바위보보다 치열한 창 한 자루! 16강부터 결승까지 5판 3선승 토너먼트 · 투구·가슴·방패·흘리기 네 기술 · 산산이 부서지는 나무 창 6종 · 장비 파손과 일격 낙마 · 영애에게 바치는 꽃 · 친구와 1대1", tags:["멀티","액션","전략","대전","역사","중세","토너먼트","3D"], post:94, pop:1, play:"royal-joust.html", verify:"royal-joust-verify.html", new:true },
  { title:"어쩌다 구국기사 : 돈키호테 엉터리 편력기", sub:"잠옷 바람의 시골 노인, 어쩌다 나라를 구하다! 산초와 함께 떠나는 밝은 2D 도트 탑다운 액션 RPG · 본편 47단계 · 의뢰 19개 · 우두머리 10 · 입는 대로 바뀌는 모습 · 결말 3가지 · 저장 슬롯 3개", tags:["롤플레잉","액션","모험","코미디","고전소설","중세","도트"], post:95, pop:3, play:"accidental-knight.html", verify:"accidental-knight-verify.html", new:true },
  { title:"황야의 철도왕 : 대륙을 이어라", sub:"1850년, 철도 회사를 세워 서부와 동부를 이어라! 지역마다 철길을 직접 놓고 월드 뷰로 넘나드는 2D 도트 철도 타이쿤 · 지역 36곳 · 거점 60곳 · 생산지 99곳 · 열차 강도 총격전과 은신처 토벌 · 저장 슬롯 3개", tags:["일반","전략","타이쿤","철도","경영","서부","역사","도트","시뮬레이션"], post:96, play:"rail-baron.html", verify:"rail-baron-verify.html", new:true },
  { title:"BENEATH : 교회 지하 실종사건", sub:"교회 지하에서 비명이 들리고 마을 사람이 사라진다! 언덕 아래에서 늪지, 고지대, 화산 평원, 설원, 숲, 사막의 무덤까지 이름 하나를 찾아가는 아홉 막짜리 2D 도트 고딕 다크판타지 액션 RPG · 딜러와 법사 · 고증 장비 165종과 유물 54종 · 구할 사람 40명 · 노멀·나이트메어·헬, 끝없이 이어지는 헬 회차 · 디버프 24종 · 저장코드로 기기 옮기기", tags:["롤플레잉","액션","던전","고딕","중세","역사","도트"], post:97, pop:1, play:"beneath-the-hill.html", verify:"beneath-the-hill-verify.html", new:true },
  { title:"산타클로스 타이쿤 : 이브의 대작전", sub:"낮에는 공방, 밤에는 썰매! 편지를 읽고 선물을 만들고 포장해 굴뚝에 쏙 던져 넣는 2D 도트 크리스마스 타이쿤 · 도시 7곳 · 우는 아이·안 자는 아이 집은 지나가기 · 루돌프 폭주·버드스트라이크·지정 선물 디버프 3종 · 요정 상점 9종 · 저장 슬롯 3개", tags:["일반","액션","타이쿤","경영","크리스마스","도트","시뮬레이션"], post:98, play:"santa-tycoon.html", verify:"santa-tycoon-verify.html", new:true },
  { title:"서유기 : 여든한 고비 - 2D 도트 택틱스 RPG", sub:"늘어나라, 여의봉! 돌원숭이의 탄생부터 성불까지 원작 백 회를 스물일곱 장으로 걷는 2D 도트 택틱스 RPG · 다섯 일행 · 높낮이·협공·오행 상극 턴제 전투 32번 · 숨은 상자 · 고증 살린 무기와 보물 · 원전 노트 · 난이도 3단계 · 서약 6종 · 저장 슬롯 3개", tags:["롤플레잉","전략","턴제","택틱스","고전소설","신화","도트"], post:101, pop:1, play:"xiyou-tactics.html", verify:"xiyou-tactics-verify.html", new:true },
  { title:"더 라스트 레퀴엠 : 마지막 진혼곡", sub:"종이 울리면 아침은 처음부터 다시 온다! 빵 냄새 나는 마을에서 시작해 검은 태양 아래로 걸어가는 2D 도트 다크판타지 액션 RPG · 검과 주문 두 갈래 · 고증 장비 157종과 유물 29종 · 지역 7곳 · 스스로 찾아내는 결말 5가지 · NORMAL부터 끝없는 HELL까지 · 저장 슬롯 3개", tags:["롤플레잉","액션","던전","다크판타지","타임루프","고딕","중세","도트"], post:102, pop:8, play:"last-requiem.html", verify:"last-requiem-verify.html", new:true },
  { title:"49일 : 윤회의 문 - 저승 열 지옥 레이스", sub:"열 지옥을 모두 건너면 심판이 끝난다! 칼산 달리기, 끓는 솥 건너기, 참말 거짓말 가리기까지 지옥마다 종목이 바뀌는 3D 저승 철인경기 · 최대 8인 레이스 · 친구와 방 코드로 함께, 빈자리는 AI · 공덕이 업보다 무거우면 해탈, 가벼우면 환생 · 난이도 3단계", tags:["액션","레이싱","생존","신화","멀티","3D"], post:103, play:"samsara-gate.html", verify:"samsara-gate-verify.html", new:true },
  { title:"VESPER : 해가 지지 않는 저녁", sub:"종은 하루에 한 번, 저 혼자 울린다! 해가 멈춘 세상에서 들판을 걷고 던전을 내려가 사람들의 이름을 되찾는 2D 도트 고딕 스토리 RPG · 직업 7종 · 지역 5곳과 던전 41층 · 고증 장비 242종과 유물 48점 · 결말 3가지 · NORMAL부터 끝없는 HELL까지 · 저장 슬롯 3개", tags:["롤플레잉","액션","던전","다크판타지","고딕","중세","역사","도트"], post:104, play:"vesper.html", verify:"vesper-verify.html", new:true },
  { title:"조용한 농장 : 대장님이 보고 계셔", sub:"돼지 대장이 되어 농장을 조용하게 다스려라! 동물이 깨닫고 불만이 오르면 점수가 떨어지는 2D 도트 통치 풍자 타이쿤 · 농장 규모 4단계 · 포고령·감시탑·폭동 · 디버프 12종 · 결말 8가지 · 역사 노트 23개 · 저장 슬롯 3개", tags:["일반","전략","타이쿤","경영","풍자","도트","시뮬레이션"], post:105, play:"quiet-farm.html", verify:"quiet-farm-verify.html", new:true },
  { title:"물보라 그랑프리 : 세계 물길 모터보트 경주", sub:"협곡의 급류부터 태평양 너울, 동해 밤바다까지! 꼬리를 흘리는 드리프트와 불꽃 부스트로 여덟 척이 겨루는 3D 모터보트 레이싱 · 코스 10곳과 갈림길 20곳 · 땅을 뛰어넘는 점프와 소용돌이 · 아침·오후·저녁·밤과 날씨 5종 · 최대 8인, 친구와 방 코드로 함께, 빈자리는 AI", tags:["액션","레이싱","멀티","3D"], post:106, play:"mulbora-gp.html", verify:"mulbora-gp-verify.html", new:true },
];
