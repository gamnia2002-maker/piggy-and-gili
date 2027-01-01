# 一福一吉｜Piggy & GiLi 專案開發筆記（PROJECT_NOTES.md）

## 專案總覽與核准規格
・正式遊戲名稱：一福一吉｜Piggy & GiLi（取代原設計藍圖暫定名 PAWS & TIDES）
・雙主角設定：
  ・男主角 Piggy：頭戴粉色小豬頭帽、休閒海灘襯衫與小豬圖案工作圍裙
  ・女主角 GiLi：頭戴奶茶色吉娃娃帽、海邊洋裝與吉娃娃圖案工作圍裙
・設計藍圖來源：`/workspace/seaside-bar-chihuahua-chatgpt.txt`
・ChatGPT 討論串：https://chatgpt.com/g/g-p-6b21442022bc8191b7f0b5a5a7f6e797/c/6b30ec98-332c-83ee-8c97-ba20c19ebf89
・服務平台：iPhone Safari 優先（直式觸控友善、避開安全區）並完整相容桌機瀏覽器
・核心定位：固定兩位真人玩家的 2.5D 等角微縮精品風海邊經營養成遊戲；任何核心玩法皆單人完整可玩、離線零懲罰、無課金貨幣

## 技術架構與 v0.2 連線預留邊界
・技術棧：React 19、TypeScript、PixiJS 8、Zustand 5、Vite、Vitest、Playwright、IndexedDB
・純引擎隔離：`src/engine/` 與 `src/data/` 以獨立 `tsconfig.engine.json`（無 DOM、無 React、無 PixiJS 依賴）驗證，確保指令層、交易防重、BFS 尋路、菜單與盲盒邏輯皆為純函式狀態轉換，方便 v0.2 直接接入 Supabase PostgreSQL 交易與節流 Realtime 同步
・視覺調色盤：奶油白（#FFF8EE）、暖木色（#C68B59）、海鹽藍（#5DA9C6）、夕陽橘（#F2995D），搭配白天／黃昏／星空三段海景光影

## v0.1 單機可玩核心原型（MVP）交付範圍
・一體化 2.5D 等角海邊世界地圖：海邊小屋（進屋時屋頂與前牆平滑自動淡出）、屋前餐車酒吧、戶外用餐區與暖色燈串、私人庭院、木棧道與觀景平台、動態海岸線波浪
・雙主角 4 方向獨立分層走路與圍裙工作服，提供一鍵切換操控 Piggy 或 GiLi，未操控角色留在場景內自主走動與互動（並明確標示為單機雙人預覽）
・餐車酒吧訂單系統：NPC 隨機造訪點餐、單指點擊接單／製作／出餐賺取海灣幣（G）、暫停營業開關、金流防重複結算（idempotency key 與狀態機鎖定）、預留雙人在線訂單上限 2 至 4 筆與最高 15% 默契小費加成邏輯
・三大消費循環完整打通：
  1. 雙區自由格位佈置（海邊小屋與屋前餐車酒吧）：購買、擺放、旋轉、移動、收納與 70% 售出；內建 BFS 連通性防卡路檢查（出入口、餐車櫃檯、備餐區、小屋入口與 NPC 動線必達）；手機端採「選物件 → 點格位 → 確認」三步驟防誤觸
  2. 菜單解鎖系統：分階段解鎖更多調酒與海邊輕食，解鎖後立即加入 NPC 點餐池並提升單筆收益
  3. 吉娃娃盲盒禮包與圖鑑系統：600 G／抽、完整 20 隻特色吉娃娃（普通 8、稀有 6、史詩 4、傳說 2）、未抽到前全黑剪影且隱藏外觀細節與名字提示、抽到後立即出現在海邊小屋與庭院自由溜達、共同保底（首抽必新、未收藏優先、4 抽必新、10 抽必史詩以上、25 抽必傳說）、重複自動轉爪印碎片（10/20/40/80）並可兌換未收藏角色（30/60/120/240）、5 級親密度養成（點擊撫摸／餵零食／陪玩）
・iOS Safari 存檔防呆（`src/storage/`）：封裝 IndexedDB，處理 `IDBDatabase` `onclose` 與 `InvalidStateError` 自動重開重試、`dirty`-only 自動存檔（無變更或暫停不空轉）、節流精準錯誤提示不洗版

## 開發、測試與語系鐵律
・文案一律使用臺灣繁體中文，0 簡體字、0 破折號，條列使用「・」
・開發工具：v0.1 使用 Codex CLI（`gpt-6.3-astra`，`medium`），檢查點 140,000 non-cached tokens，硬停損 180,000 non-cached tokens；Claude Code 0%
・自動化驗收：`npm run typecheck`、`npm run build`、Vitest 單元與整合測試、Playwright 桌機（1440×900）與 iPhone（390×844、375×667）零錯誤零溢位截圖（不錄影）
・嚴禁未經 Gary 核准合併至 `main` 或推送正式版

## 版本進度紀錄
・2026-12-27：建立公開儲存庫 `gamnia2002-maker/piggy-and-gili` 與 `feat/v0.1-mvp` 分支，鎖定 v0.1 規格與專案初始化。
・2026-12-27（v0.1 MVP 完成並開立 PR #1，待 Gary 核准）：
  ・純引擎與資料層（`src/data/`、`src/engine/`）：完成 16 道四階段餐飲菜單、16 件雙區傢俱、完整 20 隻特色吉娃娃（普通 8、稀有 6、史詩 4、傳說 2）、28×22 等角海邊世界地圖、BFS 尋路與防卡路檢查、idempotency key 金流防重、雙人協作訂單上限（2 至 4 筆）與最高 15% 默契小費加成、600 G 盲盒共同保底（首抽必新、4 抽必新、10 抽必史詩以上、25 抽必傳說）、重複轉爪印碎片與兌換、5 級親密度養成。
  ・iOS Safari 存檔防呆（`src/storage/saveStore.ts`）：實作 `IDBDatabase` `onclose`／`InvalidStateError` 自動重連重試、`dirty`-only 自動存檔與節流精準錯誤提示。
  ・2.5D 等角世界與介面（`src/renderer/`、`src/ui/`、`src/App.tsx`）：PixiJS 8 海邊小屋（進屋屋頂與前牆平滑淡出）、復古「一福一吉」餐車酒吧、戶外暖黃燈串與動態海岸波浪、白天／黃昏／星空三段光影、Piggy（粉色小豬頭帽）與 GiLi（奶茶色吉娃娃帽）四方向分層動畫與一鍵切換、20 隻吉娃娃場景漫步與點擊撫摸互動、iPhone 直式優先觸控介面、手機三步驟防誤觸佈置流程、純黑剪影吉娃娃圖鑑。
  ・自動化驗收全數通過：`npm run typecheck`（0 錯誤，含 `tsconfig.engine.json`）、`npm run build`（通過）、Vitest 70／70 通過、Playwright 桌機（1440×900）與 iPhone（390×844、375×667）3／3 通過（0 pageerrors、0 console errors、0 水平溢位）、`npm run check:text`（0 簡體字、0 破折號）。
  ・Codex（`gpt-6.3-astra medium`）實耗：第一輪 74,396 non-cached tokens，第二輪 116,422 non-cached tokens，總計 190,818 non-cached tokens（第二輪單輪收尾略超 180,000 硬停損 10,818 tokens，完成後立即停止所有 Codex 呼叫）；Claude Code 0%。
  ・本地靜態截圖（無錄影）：存於 `/workspace/piggy-and-gili/artifacts/v0.1/`（共 8 張 PNG）。

## v0.1.1 人物精品化與四方向生命力升級規格
・分支策略：由 `feat/v0.1-mvp` 切出 `feat/v0.1.1-character-art` 分支開發，未經 Gary 核准嚴禁合併至 `main` 或推動正式版。
・美術定位：由幾何粗黑線人物全面升級為日系微縮繪本精品風，採用 2.6 至 2.8 頭身比例、暖深棕主描邊（`#65483E`）與次柔棕描邊（`#967568`），固定左上方暖主光源與接觸陰影；純黑色僅保留給未解鎖吉娃娃剪影圖鑑。
・技術管線：以分層 SVG（`art/characters/**/*.svg`，人物 256×320、吉娃娃 256×256）為原始美術檔，透過 `@resvg/resvg-js`（`npm run bake:sprites`）於建置期預烘焙為高解析透明 PNG（`public/sprites/v0.1.1/`），並直接由吉娃娃透明貼圖的 Alpha 外型自動產出純黑剪影（`*-silhouette.png`）。
・四方向繪製鐵律：`south`（正面朝下）、`north`（背面朝上）、`west`（朝左）、`east`（朝右）皆獨立重繪，禁止以單純鏡射敷衍左右方向，背面必須呈現帽子後腦勺與圍裙腰部綁帶蝴蝶結。
・階段 B 審圖關卡（先行驗證）：
  ・本關卡僅製作男主角 **Piggy（粉色小豬頭帽）** 四方向站姿，以及代表吉娃娃 **草莓 Berry** 四方向造型與自動生成純黑剪影，並整合進 `SeasideWorldRenderer`。
  ・工具與額度：使用 Codex CLI（`gpt-6.3-astra`，`medium`），階段 A＋B 檢查點 30,000 non-cached tokens（硬上限 40,000），Claude Code 0%。
  ・交付審圖截圖存於 `artifacts/v0.1.1-stage-b/`（嚴禁錄影），待 Gary 確認畫風與細節後才進入階段 C 全面量產 GiLi、走路循環、NPC 與其餘 19 隻吉娃娃。

・階段 B2 審圖關卡（去貓化正統吉娃娃重修＋女主角 GiLi 四方向站姿）：
  ・依 Gary 審圖回饋與正統吉娃娃參考圖，全面重修代表吉娃娃 **草莓 Berry** 四方向分層 SVG 與純黑剪影（圓潤蘋果頭、明顯額段、45 度外張超大蝙蝠耳、立體向前突出小狗吻部與黑鼻頭、暖奶油配杏金毛色、頭頂草莓小帽不遮耳型，徹底去貓化）。
  ・同步完成女主角 **GiLi（奶茶色吉娃娃帽）** 四方向精緻站姿（2.7 頭身微縮繪本風、外張吉娃娃耳帽配可愛小吻部、栗棕及肩長髮於背面止於腰上不遮圍裙大蝴蝶結、正面小吉娃娃與爪印刺繡、帽後爪印刺繡），並整合進 `sprites.ts` 與 `SeasideWorldRenderer.ts`。
  ・自動化驗收全數通過：`npm run bake:sprites`（12 SVG 轉 16 PNG）、`npm run typecheck`（0 錯誤）、`npm run build`（通過）、Vitest 70／70 通過、Playwright 桌機與 iPhone 三尺寸 3／3 通過（0 錯誤、0 水平溢位）、`npm run check:text`（0 簡體字、0 破折號）。
  ・Codex（`gpt-6.3-astra medium`，Claude Code 0%）額度紀錄：階段 B2 實耗 46,966 non-cached tokens（input 332,230、cached 297,955、output 12,691）；v0.1.1 累計 89,513 non-cached tokens（階段 B 42,547＋階段 B2 46,966，距 180,000 硬停損尚餘 90,487）。
  ・本地審圖靜態截圖（無錄影）：存於 `artifacts/v0.1.1-stage-b2/`（共 4 張 PNG）。

・2026-12-27（階段 C 全量收尾完成並開立 PR #2，待 Gary 核准）：
  ・模組化美術生成與預烘焙管線（`scripts/generate-v011-art.mjs`、`scripts/bake-sprites.mjs`）：保留已過關的 Piggy、GiLi 與草莓 Berry 12 份原始基準 SVG 完整不動，新增 124 份分層 SVG 並透過 `@resvg/resvg-js` 預烘焙為 216 張 PNG（總檔案大小約 4.15 MB／磁碟佔用 4.5 MB，含 80 張像素級精準 Alpha 自動純黑剪影），兼顧 iPhone Safari Retina 清晰度與輕量載入。
  ・20 隻正統吉娃娃全套四方向＋自動剪影：依已過關草莓 Berry 蘋果頭＋45 度外張超大蝙蝠耳＋立體突出狗吻部基準，完成全 20 隻特色吉娃娃（普通 8 隻、稀有 6 隻、史詩 4 隻、傳說 2 隻，含蓬鬆毛體型與全套專屬帽飾配件）四方向貼圖與純黑剪影，並全面接入場景漫步與圖鑑 `Portrait` 元件（修正圖鑑圖片等比縮放 CSS 避免點擊遮擋）。
  ・6 套新版海邊顧客 NPC（`stroller` 海邊散步客、`surfer` 衝浪客、`vacationer` 度假旅人、`photographer` 攝影師、`captain` 老船長、`fan` 吉娃娃愛好者）：採與雙主角統一的 2.7 頭身繪本微縮風、暖深棕描邊 `#65483E` 與四方向獨立重繪，全面替換場景內舊版粗黑線幾何 NPC。
  ・雙主角四方向走路循環＋錯開眨眼：為 Piggy 與 GiLi 補齊每方向 `idle`／`walk1`／`walk2`／`blink` 關鍵幀，移動時依方向播放 4 幀走路循環（含雙腿透視縮短、擺手與微起伏），停止後維持最後朝向並播放錯開週期的待機呼吸與眨眼。
  ・自動化驗收全數通過：`npm run generate:art`、`npm run bake:sprites`（216 張 PNG）、`npm run typecheck`（0 錯誤，含純引擎無 DOM 隔離）、`npm run build`（通過）、Vitest **75／75 通過**（新增 `tests/unit/sprites.test.ts` 鎖定全量貼圖 manifest 完整性）、Playwright 桌機（1440×900）與 iPhone（390×844、375×667）**3／3 通過**（0 console errors、0 pageerrors、0 水平溢位）、`npm run check:text`（28 檔掃描，0 簡體字、0 破折號）。
  ・Codex（`gpt-6.3-astra medium`，Claude Code 0%）額度紀錄：階段 C 單輪實耗 **93,986 non-cached tokens**（input 1,588,944、cached 1,510,521、output 15,563）；v0.1.1 全程累計 **183,499 non-cached tokens**（階段 B 42,547＋階段 B2 46,966＋階段 C 93,986，單輪收尾略超 180,000 硬停損 3,499 tokens，取得結果後已立即停止所有 Codex 呼叫，後續僅手動修正圖鑑 CSS 與產出驗收截圖）。
  ・本地高清晰驗收截圖（無錄影）：存於 `/workspace/piggy-and-gili/artifacts/v0.1.1-final/`（共 6 張 PNG）。
・2026-12-27（Gary 核准 v0.1＋v0.1.1 正式合併至 `main` 並啟用 GitHub Pages）：
  ・PR #2（`feat/v0.1.1-character-art`）已以 merge commit `ce6e0c4` 併入 `feat/v0.1-mvp`，分支保留未刪除。
  ・新增 GitHub Pages 部署流程 `.github/workflows/deploy-pages.yml`（觸發於推送至 `main` 與手動 `workflow_dispatch`，Node 24、`npm ci`、`npm run build`，以 `actions/upload-pages-artifact@v3` 上傳 `dist`、`actions/deploy-pages@v4` 部署；Vite `base` 已設為 `/piggy-and-gili/`）。
  ・PR #1（`feat/v0.1-mvp`）隨後併入 `main`，正式試玩網址：`https://gamnia2002-maker.github.io/piggy-and-gili/`，供 Gary 以 iPhone Safari 實機試玩確認。
  ・本次合併與部署未呼叫 Codex 或 Claude Code（Codex 0 non-cached tokens、Claude Code 0%）。

## v0.1.2 手感與生命力
・2027-01-01：Gary 核准方向，改由 Claude Code 於 `claude/great-hamilton-u81i6e` 分支開發，待核准後才合併至 `main`。
・雙指縮放（`src/renderer/gesture.ts`）：兩指中心的世界座標固定，縮放與平移同時成立；放開一指可接續拖曳，不會誤觸地面。
・顧客走位（`src/renderer/visitors.ts`）：由入口走到點餐處、依序遞補、付款後由出口離場並浮出實收金額；純畫面表現，不寫入存檔，也不影響訂單計時。角色改依腳底位置排序遮擋。
・盲盒開箱（`src/ui/Unbox.tsx`）：搖晃、揭曉、稀有度光暈與粒子，點一下可略過；碎片兌換直接揭曉；支援系統「減少動態效果」。
・聲音（`src/audio/`）：Web Audio 即時合成音效與海浪環境音，不下載音檔；縮放列新增開關，設定獨立存於 `localStorage`，切到背景自動暫停。
・主畫面圖示：`art/icon/app-icon.svg` 以 `npm run bake:icons` 產出 PNG，搭配 `manifest.webmanifest`；未加入離線快取。
・已知待辦：餐車櫃檯格位與車身重疊，夥伴走到調酒台時會疊在車身前方（v0.1 既有問題），需重新規劃餐車碰撞範圍與工作站位置。
