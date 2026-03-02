## Plan：在側邊欄新增「我的最愛」收藏功能  

**TL;DR**  
要讓使用者可以在側邊欄的導覽連結上按星號收藏，並且把收藏紀錄存在資料庫中，我們需要：

1. **資料層**：新增 `favorites` 資料表、型別、資料存取函式。
2. **後端 API**：建立 `/api/favorites` route handler提供 GET/POST/DELETE，並利用目前的 Next‑Auth 取得使用者身分。
3. **前端元件**：在 `NavLinks`（`use client`）加上星號按鈕、讀取/切換收藏、視覺上標記已收藏項目。
4. **資料種子**：更新 `seed/route.ts` 與 `placeholder-data.ts`，確保啟動種子時會建立新表並可加入示範資料。
5. 若需要，修改 `auth.ts` 以便匯出 `getUser` 幫助 API 取得使用者 id。

收藏項目顯示方式依照您的選擇：**星號圖示放在原來連結旁，不另劃分區塊，排序維持不變**。

---

### 步驟

1. **資料型別 & schema**

   - 在 `app/lib/definitions.ts` 增加：
     ```ts
     export type Favorite = {
       id: string;
       user_id: string;
       name: string;
       href: string;
     };
     ```
   - 在 `app/lib/placeholder-data.ts` 新增 `favorites` 陣列（至少包含一筆給 demo 用），並 export。
   - 修改 `app/seed/route.ts`：
     - 在 `seedUsers()` 之後新增 `seedFavorites()` 建表：
       ```sql
       CREATE TABLE IF NOT EXISTS favorites (
         id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
         user_id UUID NOT NULL REFERENCES users(id),
         name TEXT NOT NULL,
         href TEXT NOT NULL,
         UNIQUE(user_id, href)
       );
       ```
     - 將 placeholder favorites 用 `INSERT … ON CONFLICT DO NOTHING` 填入。

2. **資料存取函式**

   在 `app/lib/data.ts`（檔案已有多個 fetch 函式）加上：

   - `fetchFavorites(userId: string): Promise<Favorite[]>`
   - `addFavorite(userId: string, name: string, href: string): Promise<void>`
   - `removeFavorite(userId: string, href: string): Promise<void>`

   函式內部使用現有的 `sql` 物件執行對應的 SELECT/INSERT/DELETE；拋出錯誤或回傳空陣列。

3. **後端 Route**

   新增檔案 `app/api/favorites/route.ts`：

   - 導入 `db` 或 `postgres`、`getServerSession`（`next-auth/next`）、`authConfig`、以及剛剛匯出的 `getUser`。
   - `GET` 讀取 session、透過 email 查 id、呼叫 `fetchFavorites`，回傳 JSON。
   - `POST` 解析 body `{name, href}`, 驗證 session、執行 `addFavorite`、回傳 201。
   - `DELETE` 可接受 query `?href=` 或 body `{href}`，執行 `removeFavorite`。
   - 未登入回 401；錯誤回 500。

   此 route 將成為前端 `fetch` 的目標。

4. **Auth 辅助**

   - 修改 `auth.ts`：把原本的 `getUser` 改為 `export async function getUser…`，以供 API route 查詢 id。
   - （選項）若要將使用者 id 放進 session，可在 `authConfig.callbacks.session` 補充。

5. **前端改動**

   編輯 `app/ui/dashboard/nav-links.tsx`（現為 client component）：

   - 定義介面 `LinkItem = { name:string; href:string; icon:ComponentType }`。
   - state：`favorites: string[]`（儲存 hrefs）。
   - `useEffect` on- mount fetch `/api/favorites`，把回傳的 hrefs 存到 state。
   - 渲染時，每個 link 前/後放一個星號按鈕(`StarIcon`/`StarIconSolid`)；`onClick` 觸發 `toggleFavorite(link)`。
   - `toggleFavorite` 呼叫 `/api/favorites` POST/DELETE，並更新 local state；若發生 401，可以忽略（未登入時不顯示星號或置灰）。
   - 已收藏的連結使用填滿星或特殊顏色。
   - 保留原有排序（user 選了「保持原位」）。

   `SideNav` 不需改變，因為收藏控制都在 `NavLinks` 內。

6. **驗證與測試**

   - 重新執行 seed route (`/seed`) 以建立 `favorites` 表。
   - 使用已有帳號登入，進入 dashboard，應能看到每個選單右側的空心星。
   - 點擊任一星號，網頁發出 POST，星號變實心，頁面重整後狀態持久。
   - 再次點擊，送 DELETE，回到空心星。

7. **決策**

   - 收藏資料儲存在資料庫，與使用者綁定。
   - 收藏顯示為星號圖示，位置與現有連結並列，排序不改變。
   - 利用現有的 `postgres`/`db` 模式和 Next‑Auth 來識別使用者。

---

### 驗證

- 使用 `curl` 或瀏覽器測試 `/api/favorites` 各種方法，並確認查詢參數/回傳值符合預期。
- 使用者登入後点击星號應觸發對應的 API，資料庫中有正確紀錄。
- 手動執行 `pnpm dev` 使用者界面操作，收藏應該保留並在重新載入時顯示。

> **注意**：若 Next‑Auth 的 session 不包含 user.email，可能需在 `authConfig.callbacks.session` 補充，或在 API route 直接查詢 `users` 表來映射 session，本文方案以後者為準。
