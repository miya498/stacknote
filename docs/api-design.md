# StackNote API設計書

| 項目 | 内容 |
| --- | --- |
| バージョン | v0.1-draft |
| 作成日 | 2026-12-02 |
| ステータス | レビュー待ち（設計方針合意済み、実装未検証） |
| 対象 | [Issue #7](https://github.com/miya498/stacknote/issues/7) |
| 前提 | [要件定義書](requirements.md)、[DB設計書](database-design.md)、[AGENTS.md](../AGENTS.md) |

[Issue #5の構成設計](https://github.com/miya498/stacknote/blob/docs/5-architecture/docs/architecture.md)、[Issue #6の画面設計](https://github.com/miya498/stacknote/blob/docs/issue-6-screen-design/docs/screen-design.md) の作業ブランチを参照した。両設計のマージ後に相対リンクへ変更する。認証APIの詳細は [Issue #8](https://github.com/miya498/stacknote/issues/8) で確定する。

## 1. 基本方針

- REST / JSON、ベースパス /api/v1。Reactは同一オリジンの相対パスでアクセスする。
- 正常時は用途別DTOを直接返却し、異常時はRFC 9457 Problem Details（application/problem+json）。EntityやSpring DataのPageの内部構造を公開しない。
- ControllerはHTTP入出力、Serviceは認可・業務ルール・トランザクション、RepositoryはDBアクセスを担当する。
- 認証はSpring Security / HttpSession。ユーザーIDをリクエストに含めず認証主体から取得する。他ユーザーのデータや論理削除済み記事は404。CSRF対策を適用する。
- JSONのフィールド名はcamelCase。日時はUTCのISO 8601、ステータスは DRAFT / SAVED。リクエストのenumは大文字で指定する。
- ID・versionはDB BIGINT / Java Long。JSONでは整数を採用する初期案とし、JavaScriptの安全な整数範囲（2^53-1）を超える値を扱う必要が生じる場合は文字列化と互換性を検討する。
- 更新時のversion検証は必須。サーバーが生成するID・日時・所有者はクライアントから指定しない。正規化・文字数の詳細はDB設計書を正とする。
- 一覧・詳細等の非公開応答は Cache-Control: no-store を基本とし、ブラウザ等の永続キャッシュを避ける。TanStack Queryのメモリキャッシュとは区別する。

## 2. エンドポイント一覧

以下のパスはすべて /api/v1 を前置する。idは正の整数。認証領域を除く全APIで認証・所有者の検証を必須とする。

| メソッド | パス | 成功 | 用途 |
| --- | --- | --- | --- |
| GET | /articles | 200 | 一覧・検索 |
| GET | /articles/{id} | 200 | 詳細取得 |
| POST | /articles | 201 | 記事・下書き作成 |
| PUT | /articles/{id} | 200 | 編集・通常保存・下書き保存 |
| PATCH | /articles/{id}/favorite | 200 | お気に入り登録・解除 |
| DELETE | /articles/{id} | 204 | 論理削除 |
| GET | /categories | 200 | カテゴリ一覧・記事数 |
| POST | /categories | 201 | カテゴリ作成 |
| PUT | /categories/{id} | 200 | 名称変更 |
| DELETE | /categories/{id} | 204 | 物理削除・記事を未分類化 |
| GET | /tags | 200 | タグ一覧・記事数・入力候補 |
| POST | /tags | 201 | タグ作成 |
| PUT | /tags/{id} | 200 | 名称変更 |
| DELETE | /tags/{id} | 204 | 物理削除・紐づけ解除 |
| GET | /auth/me | 200 | 認証主体の取得（暫定） |
| GET | /auth/csrf | 200 | CSRFトークン取得（暫定） |
| POST | /auth/login | 200 | ログイン（暫定） |
| POST | /auth/logout | 204 | ログアウト（暫定） |
| PUT | /auth/password | 204 | パスワード変更（暫定） |

計19 API（認証5件は契約案）。標準テンプレートはフロントエンドの定数で提供し、独自テンプレート・復元・公開登録のAPIはMVP外。201ではLocationヘッダーで作成リソースのパスを返す。分類の単体取得APIは初期には設けないため、分類のLocationはリソース識別用であり、単体GETの提供を保証しない。

## 3. 記事DTO・操作

### 3.1 作成・更新

CreateArticleRequestの例：

~~~json
{
  "title": "Spring Securityの学習",
  "content": "## 概要\nセッション認証を学ぶ。",
  "categoryId": 2,
  "tagIds": [10, 11],
  "newTagNames": ["Spring Security"],
  "status": "SAVED"
}
~~~

UpdateArticleRequestは同じ編集対象の全項目とversionを受け取る。

~~~json
{
  "title": "Spring Securityの学習",
  "content": "## 概要\n学習途中のメモ",
  "categoryId": null,
  "tagIds": [10],
  "newTagNames": [],
  "status": "DRAFT",
  "version": 3
}
~~~

| フィールド | 型 | ルール |
| --- | --- | --- |
| title | string | 必須、空白除去後1〜100文字 |
| content | string | 必須（NULL不可）、最大100,000文字、DRAFTは空可、SAVEDは空白のみ不可 |
| categoryId | integer / null | 必須のキー、未分類はnull、指定時は本人のカテゴリ |
| tagIds | integer[] | 必須、空配列可、正のID・NULL要素不可 |
| newTagNames | string[] | 必須、空配列可、各要素はタグ名制約に従う |
| status | string | DRAFT / SAVED、必須 |
| version | integer | PUT時のみ必須、0以上 |

作成時はisFavorite=false、更新時は既存のお気に入りを維持する。PUTは記事の編集可能な主要項目の置換であり、監査情報・お気に入りは対象外とする。省略による部分更新は扱わない。新規タグを記事保存と同じトランザクションで作成し、既存の正規化名と一致した場合は再利用する。既存IDと新規名の解決後、タグは重複排除した集合で最大10件。各入力配列も最大10要素を初期案とする。本人以外・存在しない分類のIDは存在を区別しない404を返す。

DRAFT / SAVEDは相互に変更可。公開を意味しない。新規下書き保存でPOSTが成功した場合は返されたIDで編集画面へ遷移し、その後の下書き保存はPUTで同一記事を更新して編集画面に留まる。通常保存は詳細へ遷移する。保存失敗時は入力を維持する。

### 3.2 詳細レスポンス

ArticleDetailResponseの例（取得200、作成201、編集200）：

~~~json
{
  "id": 123,
  "title": "Spring Securityの学習",
  "content": "## 概要\nセッション認証を学ぶ。",
  "category": { "id": 2, "name": "バックエンド" },
  "tags": [
    { "id": 10, "name": "Java" },
    { "id": 12, "name": "Spring Security" }
  ],
  "status": "SAVED",
  "isFavorite": false,
  "createdAt": "2026-12-02T00:00:00Z",
  "updatedAt": "2026-12-02T00:10:00Z",
  "version": 3
}
~~~

categoryはnull可、tagsは空配列可。分類の埋め込みは id / name の参照DTOとし、管理画面用の件数やversionは含めない。タグの表示順はnormalized_name昇順、id昇順を初期案とする。deleted_at、user_id、内部認証情報を返さない。

ArticleSummaryResponseは詳細のcontentをexcerptに置き換えたもの。excerptはMarkdown原文の先頭最大200コードポイント（初期案）で、一覧ではテキストとして表示し、生HTMLとして解釈しない。全本文は詳細取得でのみ返す。

### 3.3 お気に入り更新

PATCH /articles/{id}/favorite の UpdateFavoriteRequest：

~~~json
{
  "isFavorite": true,
  "version": 3
}
~~~

両フィールド必須。状態の反転ではなく変更後の状態を指定する。200で最新の以下のDTOを返す。

~~~json
{
  "id": 123,
  "isFavorite": true,
  "version": 4,
  "updatedAt": "2026-12-02T00:15:00Z"
}
~~~

お気に入りも記事の更新としてversion・updatedAtを更新する（変更なしの場合の増分要否は実装時に確認）。再送しても意図せず反転しないが、古いversionの再送は409となり得る。

### 3.4 削除

DELETE /articles/{id}?version=3

削除時にもversion必須とする。DELETEのJSON本文には依存せず、クエリパラメータで指定する方式をレビュー案とする。204では本文を返さない。論理削除済みは404。関連タグは維持するが、一覧・検索・詳細・分類件数から除外する。復元・ゴミ箱はMVP外。

## 4. 検索・ソート・ページング

GET /articles のクエリパラメータ：

| パラメータ | 型 | 既定値・制約 |
| --- | --- | --- |
| keyword | string | 未指定、最大200コードポイント（初期案）、空白除去後空なら未指定扱い |
| categoryId | integer | 未指定、正のID |
| uncategorized | boolean | false、trueでcategory_id IS NULL |
| tagIds | integer[] | 未指定、同名パラメータを繰り返す、最大10個、重複排除 |
| status | string | 未指定、DRAFT / SAVED |
| favorite | boolean | 未指定なら両方、true / falseで絞り込み |
| page | integer | 0、0以上 |
| size | integer | 20、1〜100 |
| sort | string | updatedAt、createdAt / updatedAt / title |
| direction | string | DESC、ASC / DESC |

categoryIdとuncategorized=trueの同時指定は400。未知・他ユーザーの分類を検索条件に指定した場合は一致なし（0件）、更新時の参照エラーとは区別する。無効な型・値・範囲は400。未指定の条件は絞り込まない。

例：GET /api/v1/articles?keyword=Spring&tagIds=10&tagIds=11&page=0&size=20&sort=updatedAt&direction=DESC

- タイトル・本文・タグ名のいずれかの部分一致（OR）。大文字小文字は区別しない（PostgreSQLの照合・ILIKE等を利用、Unicodeの境界は検証）。検索語は一つの文字列として扱う。%・_・エスケープ文字はリテラルとして検索し、パラメータバインドを利用する。
- 複数タグはAND。その他の指定条件同士もAND。所有者・未削除条件は常に適用。
- Offset方式、0始まり。ORDER BYには指定したソート項目とタイブレーカーid DESCを使用する（既定はupdatedAt DESC, id DESC）。許可したソートキーを内部の固定カラムへマッピングする。タイトルの厳密な照合順序はDB構築時に検証する。
- 0件・範囲外ページは200でcontent=[]。大量のOFFSETやJava/DBの型上限を超える値は400とする。ページ間でデータが変更された場合の重複・欠落を完全に防ぐ方式ではない。
- 多対多検索は記事単位でページング・COUNTを実行する。EXISTSやIDページの一括取得を検討し、重複・N+1を避ける。

PageResponse<ArticleSummaryResponse> の例（1件だけ一致した場合）：

~~~json
{
  "content": [
    {
      "id": 123,
      "title": "Spring Securityの学習",
      "excerpt": "## 概要\nセッション認証を学ぶ。",
      "category": { "id": 2, "name": "バックエンド" },
      "tags": [{ "id": 10, "name": "Java" }],
      "status": "SAVED",
      "isFavorite": false,
      "createdAt": "2026-12-02T00:00:00Z",
      "updatedAt": "2026-12-02T00:10:00Z",
      "version": 3
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1,
  "hasNext": false
}
~~~

totalElementsは絞り込み後の全件数、totalPagesはsizeに基づく総ページ数（0件は0）、hasNextは次ページの有無。

画面URLはIssue #6のq、categoryId、tagIds（カンマ区切り）、status（小文字）、favorite、page（1始まり）、sort、direction（小文字）を基本とし、API境界でkeyword、繰り返しtagIds、大文字enum、page-1へ変換する。uncategorizedも画面URLで保持する案。検索・絞り込み・ソート変更時に先頭ページへ戻す。画面の300msデバウンス・IME処理・戻る進むへの同期を維持する。削除で最終ページが空になったときは総件数に基づき有効ページへ戻す。

## 5. カテゴリ・タグAPI

共通のリクエスト／レスポンス形式を基本とし、業務ルールは個別に実装する。

GET /categories および GET /tags は配列を直接返す。任意のkeyword（最大50コードポイント、部分一致・大小文字区別なし）で名称検索・タグ補完を行う初期案。指定なしは全件。normalized_name ASC, id ASCで並べ、初期はページングなし。候補画面では表示件数をUIで調整する。分類数の増加に応じてサーバー側ページングを再検討する。

~~~json
[
  {
    "id": 10,
    "name": "Java",
    "articleCount": 12,
    "createdAt": "2026-12-02T00:00:00Z",
    "updatedAt": "2026-12-02T00:00:00Z",
    "version": 0
  }
]
~~~

articleCountは本人の論理削除されていない記事数（DRAFTとSAVEDを含む）。未使用の分類も0件として返す。記事数は集計値であり、分類Entityのversionとは別に変動する。

POST /categories、POST /tags（201、作成した分類DTO）：

~~~json
{ "name": "Spring Boot" }
~~~

PUT /categories/{id}、PUT /tags/{id}（200、更新した分類DTO）：

~~~json
{ "name": "Spring Framework", "version": 2 }
~~~

nameは必須、空白除去後1〜50文字。正規化名の重複は同一ユーザー内で409。PUTで自分自身の正規化名と一致する場合は名称変更を許可する（他の分類との重複は拒否）。DELETE /categories/{id}?version=2 および DELETE /tags/{id}?version=2 は204。分類削除は記事を消さず、未分類化または紐づけ解除と関連記事の監査・排他情報更新を同一トランザクションで実施する。確認画面の記事数は参考値であり、削除直前の厳密な影響件数の保証はしない。

## 6. 認証API（暫定・Issue #8で確定）

| 操作 | 入出力の案 | 備考 |
| --- | --- | --- |
| GET /auth/me | 200 {id, email} / 401 | 認証主体の取得 |
| GET /auth/csrf | 200 トークン情報 | 未認証時の取得・トークン更新を含む具体方式は#8 |
| POST /auth/login | email, password → 200 | JSON認証方式・成功失敗ハンドラーは#8 |
| POST /auth/logout | 204 | サーバー側セッション失効 |
| PUT /auth/password | currentPassword, newPassword, confirmPassword → 204 | 現在パスワード確認・再認証案 |

ログイン・CSRF取得以外は認証を要求する案。ログイン・ログアウトを含む状態変更時のCSRF対策、Cookie属性、認証失敗・試行制限、パスワードポリシー、ユーザーversionによるパスワード更新競合、セッション失効範囲は#8で契約を確定する。秘密情報をURL・ログ・レスポンスに含めない。画面上のアクセス制御だけで認可しない。

## 7. 楽観的ロック・キャッシュ・画面連携

1. GETで取得したversionを編集開始時の値としてフォームに保持する。
2. PUT/PATCH/DELETEでそのversionを送る。サーバーは認証主体・対象の存在を確認し、リクエストとEntityのversionを比較する。JPA @Versionによりトランザクション中の競合も検出する。
3. 更新成功後は新しいversionを返す（DELETEは204）。フロントは最新の応答でフォームの基準値を更新する。
4. 競合時は409。編集中の入力を自動で破棄せず、最新情報確認と再編集を案内する。古いversionを単に最新値へ置換して無条件再送しない。

お気に入りだけUIの楽観的更新を行うというIssue #6の方針を採用する。DBの楽観的ロックとは別概念。対象Queryをキャンセルし、変更前を退避、暫定的に表示を反映、成功時は応答でversion等を同期、失敗時は当該変更のみ復元し通知、完了時はinvalidateする。同じ記事への更新の同時送信を防ぐ。お気に入り絞り込み・件数・並び順は再取得で確定する。

その他の更新は成功応答後に反映。記事更新・分類更新は一覧/詳細/分類件数等を無効化する。バックグラウンド取得で編集中のフォームとversionを上書きしない。401時はログイン失敗とセッション失効を区別し、失効時は非公開Queryをキャンセル・消去する。未保存データの再認証時の扱いは#8に引き継ぐ。

## 8. HTTPステータスとエラー契約

| ステータス | 用途 |
| --- | --- |
| 200 OK | 取得・更新 |
| 201 Created | 作成（Location） |
| 204 No Content | 削除・ログアウト等 |
| 400 Bad Request | JSON不正、型・必須・範囲・業務入力制約違反 |
| 401 Unauthorized | 未認証・セッション切れ・認証失敗（#8で確定） |
| 403 Forbidden | 権限不足・CSRF失敗 |
| 404 Not Found | 対象不存在、他人所有、論理削除済み |
| 405 Method Not Allowed | 未対応HTTPメソッド |
| 415 Unsupported Media Type | 未対応Content-Type |
| 409 Conflict | version競合・名称重複 |
| 429 Too Many Requests | ログイン試行制限（#8） |
| 500 Internal Server Error | 予期しないサーバーエラー |

エラー本文はRFC 9457準拠を基本とする。Spring MVCの標準エラーも共通形式に変換する。メソッド不許可のAllow等、HTTPで必要なヘッダーは保持する。401の認証チャレンジ等の詳細は#8で確認する。

~~~json
{
  "type": "urn:stacknote:problem:version-conflict",
  "title": "Version Conflict",
  "status": 409,
  "detail": "記事が別の端末で更新されています。",
  "instance": "/api/v1/articles/123",
  "code": "ARTICLE_VERSION_CONFLICT"
}
~~~

typeはエラー種別のURI、titleは固定の概要、statusはHTTPステータスと一致、detailは安全な説明、instanceは発生リクエストのパス（クエリ・秘密情報は含めない）、codeは安定したアプリ独自コード。入力エラーにはerrorsを追加する。

~~~json
{
  "type": "urn:stacknote:problem:validation-error",
  "title": "Validation Error",
  "status": 400,
  "detail": "入力内容を確認してください。",
  "instance": "/api/v1/articles",
  "code": "VALIDATION_ERROR",
  "errors": [
    { "field": "title", "message": "タイトルは必須です。" }
  ]
}
~~~

fieldはリクエストのフィールド名・配列要素のパス。フォーム全体のエラーはfieldを省略できる。入力された秘密情報・SQL・スタックトレース・内部例外のメッセージは返さない。フロントはcodeで処理を分岐し、未知のcodeでもHTTPステータスで安全に処理する。

| code | status | 意味 |
| --- | --- | --- |
| VALIDATION_ERROR | 400 | 入力制約違反 |
| INVALID_REQUEST | 400 | JSON・パラメータ不正 |
| AUTHENTICATION_REQUIRED | 401 | 未認証 |
| INVALID_CREDENTIALS | 401 | 認証失敗（暫定） |
| ACCESS_DENIED | 403 | 権限不足 |
| CSRF_INVALID | 403 | CSRF失敗 |
| ARTICLE_NOT_FOUND | 404 | 記事取得不可 |
| CATEGORY_NOT_FOUND | 404 | カテゴリ取得不可 |
| TAG_NOT_FOUND | 404 | タグ取得不可 |
| NOT_FOUND | 404 | その他の対象なし |
| METHOD_NOT_ALLOWED | 405 | メソッド不許可 |
| UNSUPPORTED_MEDIA_TYPE | 415 | メディアタイプ不許可 |
| ARTICLE_VERSION_CONFLICT | 409 | 記事の競合 |
| CATEGORY_VERSION_CONFLICT | 409 | カテゴリの競合 |
| TAG_VERSION_CONFLICT | 409 | タグの競合 |
| USER_VERSION_CONFLICT | 409 | ユーザーの競合（暫定） |
| CATEGORY_NAME_DUPLICATED | 409 | カテゴリ名重複 |
| TAG_NAME_DUPLICATED | 409 | タグ名重複・同時作成競合 |
| CONCURRENT_MODIFICATION | 409 | 関連データの更新競合 |
| RATE_LIMITED | 429 | 試行制限（暫定） |
| INTERNAL_SERVER_ERROR | 500 | 内部エラー |

codeの一覧は初期契約案。分類と記事の複合FK違反は原因を検証し、業務上の参照先なし・競合として安全に変換する。未知の整合性違反を一律409にしない。

Spring MVCは @RestControllerAdvice / @ExceptionHandler（ResponseEntityExceptionHandlerの利用も検討）、SecurityフィルターはAuthenticationEntryPoint / AccessDeniedHandler / 認証失敗処理を用いる。トランザクションのflush・commit時の楽観的ロック例外も共通ハンドラーで変換する。DTOの形式検証とServiceの業務検証を分離する。

## 9. OpenAPI・実装方針

Markdownで契約を事前設計し、実装後にspringdoc-openapiでOpenAPI仕様を生成するハイブリッド方式を採用。初期はOpenAPI Generator等のコード自動生成を導入しない。Controller・Java record DTO・TypeScriptの型・Fetchクライアントを手動で実装し理解する。

| 環境 | Swagger UI | OpenAPI仕様 |
| --- | --- | --- |
| Local | 有効 | 有効 |
| CI | 原則無効 | 契約検証ジョブのみ有効 |
| Production | 無効 | 無効 |

開発時の標準パスは /swagger-ui/index.html、/v3/api-docs、/v3/api-docs.yaml。v3はAPIのv1とは別。開発時も非公開データの認証・CSRFを省略しない。SwaggerからのCookie/CSRF付き操作は#8と合わせて確認する。

~~~yaml
springdoc:
  api-docs:
    enabled: false
  swagger-ui:
    enabled: false
~~~

本番設定例。実際のライブラリ版・設定プロパティ・公開範囲は環境構築時に検証する。API変更のPRでMarkdown、実装、OpenAPIの生成結果、フロントの型・関連テストを確認する。CIでOpenAPI仕様の差分検証を自動化するかは後続で判断する。生成YAMLの常時コミットは初期必須としない。

## 10. テスト・未決事項

実装時の確認項目（未実施）：

- [ ] 主要14業務APIの正常系・入力不正・認可・404、認証APIは#8確定後に追加。
- [ ] 作成Location・204本文なし・Problem DetailsのContent-Type、code・statusの整合。
- [ ] 記事/分類の古いversion、タグのみ変更時のversion、分類削除との競合。
- [ ] 新規タグと記事の原子性、重複名、別ユーザーID、タグ数上限。
- [ ] ANDタグ検索、ORキーワード検索、ワイルドカードのリテラル処理、未分類、論理削除除外、空ページ、安定ソート、総件数。
- [ ] フォーム保持、409時の再取得・再編集、キャッシュ更新、セッション失効。
- [ ] 開発Swagger実行・本番ドキュメント無効、生成仕様と契約の整合。

| 残事項 | 対応先 |
| --- | --- |
| 認証・CSRF・パスワード変更時の契約、セッション処理 | Issue #8 |
| 分類削除と記事変更の競合制御、version確定タイミング、無変更時の扱い | DB/JPA実装前検証 |
| DTO詳細（長さの境界、検索時のUnicode照合、エラーコード追加） | 実装・テスト |
| UIの未分類条件、画面URLとAPI変換、お気に入り更新方針の既存構成設計との差 | #5/#6のレビューと実装 |
| OpenAPIライブラリ版・CI検証 | 環境構築・CI設計 |

Issue #5の初期案は楽観的UI更新を導入しないが、Issue #6の後続画面設計ではお気に入りのみ採用している。本書は後続の画面方針に合わせた。#5側の記載修正は別途行い、本PRでは他Issueのファイルを変更しない。

## 11. 要件対応・改訂履歴

| 要件 | 対応箇所 |
| --- | --- |
| F002–008、F011–013 | 第2〜4章、第7章 |
| F009–010、F025–028 | 第4〜5章 |
| F020–021 | 第2章（フロント定数、画面設計参照） |
| F001、F029 | 第6章（#8で確定） |
| NFR015 | 第9章 |
| TBD003、004、012 | 第3〜5章、DB設計書 |

設計上の対応であり実装・テスト完了を示さない。MVP最終承認や他Issueのレビュー完了を代替しない。

| バージョン | 日付 | 内容 |
| --- | --- | --- |
| v0.1-draft | 2026-12-02 | Issue #7の合意事項・最終提案を反映。レビュー用初版 |
