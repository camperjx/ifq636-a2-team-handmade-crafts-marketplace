# API reference

Send JSON request bodies with `Content-Type: application/json`. Protected routes require `Authorization: Bearer <token>`. Authentication uses the current persisted account role; client-supplied ownership fields are not trusted. IDs use 24 hexadecimal characters.

## Accounts

| Method / route | Access | Request body | Success |
| --- | --- | --- | --- |
| `POST /api/auth/register` | Public | `name`, `email`, `password`; optional `role` | `201` User |
| `POST /api/auth/login` | Public | `email`, `password` | `200` User with `token` |
| `GET /api/auth/profile` | Authenticated | None | `200` User |
| `PUT /api/auth/profile` | Authenticated | One or more of `name`, `email`, `address` | `200` User |

Roles are `buyer` and `seller`; an omitted registration role defaults to `buyer`. Profile updates cannot change roles or passwords. A User response contains `id`, `name`, `email`, `role` and `address`; password hashes are never returned.

## Products

| Method / route | Access | Request body | Success |
| --- | --- | --- | --- |
| `GET /api/products` | Public | None; optional query `q`, `sort` | `200 {products}`; active listings |
| `GET /api/products/mine` | Seller | None | `200 {products}`; owned active and archived listings |
| `GET /api/products/:id` | Public for active; owning Seller for archived | None | `200 {product}` |
| `POST /api/products` | Seller | `title`, `description`, `category`, `priceCents` | `201 {product}` |
| `PATCH /api/products/:id` | Owning Seller | One or more editable fields; optional `status: "archived"` | `200 {product}` |

Title, description and category are trimmed, nonempty strings with maximum lengths of 120, 2000 and 60 characters respectively. Prices are positive safe-integer AUD cents: `2500` represents AUD 25.00. Ownership, initial status, IDs and timestamps are server-controlled. Unsupported body fields are rejected.

Products are created as `active`. Archiving is permanent through this API; archived records cannot be edited or reopened. They leave public reads but remain available to their owning Seller. Sending an Authorization header to a public Product route still requires that header to be valid.

Catalogue search: `q` is optional and matches product titles as a literal, case-insensitive substring after trimming; it may contain at most 100 characters. `sort` is `newest` (default, newest first) or `price_asc` (lowest price first); products with the same value are ordered by ID. Any other query key, a repeated key or another sort value returns `400 VALIDATION_ERROR`.

A Product response contains `id`, `sellerId`, `title`, `description`, `category`, `priceCents`, `status`, `createdAt` and `updatedAt`.

## Order requests

| Method / route | Access | Request body | Success |
| --- | --- | --- | --- |
| `POST /api/orders` | Buyer | `productId`, `quantity` | `201 {order}` |
| `GET /api/orders/mine` | Buyer | None | `200 {orders}`; own requests |
| `GET /api/orders/seller` | Seller | None | `200 {orders}`; requests for owned products |
| `GET /api/orders/:id` | Related Buyer or Seller | None | `200 {order}` |
| `PATCH /api/orders/:id/status` | Owning Seller | `status`, `expectedStatus` | `200 {order}` |

Quantity must be a JSON integer from 1 to 100. The backend derives Buyer, Seller, product title, unit price and total; clients submit only the listed request fields. Totals must remain positive safe integers. Unsupported body fields and Order read query filters are rejected.

| Current status | Permitted next status |
| --- | --- |
| `pending` | `accepted` or `rejected` |
| `accepted` | `completed` |
| `rejected`, `completed` | None |

The update is conditional on the persisted `expectedStatus`. A stale or disallowed transition returns `409`; reload the request before deciding on another action. An unknown status value returns `400`. Archived products cannot receive new requests. Existing requests retain their saved title and price after Product edits or archive.

An Order response contains `id`, `buyerId`, `sellerId`, `productId`, `productTitle`, `unitPriceCents`, `quantity`, `totalCents`, `status`, `createdAt` and `updatedAt`.

## Saved products

| Method / route | Access | Request body | Success |
| --- | --- | --- | --- |
| `GET /api/saved-products` | Buyer | None | `200 {items}`; own saved products, newest saved first |
| `PUT /api/saved-products/:productId` | Buyer | None or `{}` | `201 {item}` when new; `200 {item}` when already saved |
| `DELETE /api/saved-products/:productId` | Buyer | None or `{}` | `204`, also when nothing was saved |

An item contains `productId` and `savedAt`. The Buyer comes from the token; body fields, query parameters and malformed IDs return `400`, Guests `401` and Sellers `403`. Only an active product can be newly saved; otherwise the response is `404 PRODUCT_NOT_FOUND`. Saving again is safe and keeps one relationship; removing never deletes the Product. Responses are sent with `Cache-Control: no-store`.

Each listed item contains `productId`, `savedAt` and `product`. `product` is the public Product response for an active product, or `null` when the product was archived or removed, so no earlier title, price or Seller details are returned.

## Notifications

| Method / route | Access | Request body | Success |
| --- | --- | --- | --- |
| `GET /api/notifications` | Buyer or Seller | None | `200 {notifications}`; own notifications, newest first |
| `PATCH /api/notifications/:id/read` | Recipient Buyer or Seller | None or `{}` | `200 {notification}` |

The recipient comes from the token. Marking as read sets `readAt` only the first time; repeating it returns the original `readAt`. Opening the linked request does not mark a notification read.

A notification contains `id`, `orderId`, `type`, `status`, `title`, `message`, `createdAt` and `readAt` (`null` while unread). `title` and `message` come from fixed server templates.

Query parameters and body fields return `400`, a malformed ID `400 INVALID_NOTIFICATION_ID`, Guests `401` and other roles `403`. 

A missing notification and another account's notification both return `404 NOTIFICATION_NOT_FOUND`. Responses are sent with `Cache-Control: no-store`.

## Errors and availability

Errors contain `code` and `message`; validation errors can also contain a field-keyed `errors` object.

| HTTP status | Meaning / representative codes |
| --- | --- |
| `400` | Invalid fields, JSON or IDs: `VALIDATION_ERROR`, `INVALID_PRODUCT_ID`, `INVALID_ORDER_ID`, `INVALID_NOTIFICATION_ID` |
| `401` | Missing, invalid or expired authentication; unavailable account or incorrect login credentials |
| `403` | Wrong role, unrelated ownership or unavailable persisted role |
| `404` | Missing/inaccessible Product, missing or another account's notification, absent Order or unknown API route |
| `409` | Duplicate email, archived Product action or stale/illegal Order transition |
| `413` | Request body exceeds the accepted size |
| `500` | Safe service failure; do not infer whether a write committed |

`GET /api/health` is public and uncached. It returns `200` when the database driver is connected and `503` otherwise, without exposing credentials or configuration.

## Order notification side effects (EP06)

After a successful new Order, the application attempts to save one Seller notification. After a successful conditional accepted/rejected/completed update, it attempts one Buyer notification. Rejected requests and failed CAS operations create no notification. Order writes and notification writes are separate; a notification failure or process crash can leave a committed Order without a message. There is no automatic retry, replay, backfill or historical migration. Order success responses and saved price/title snapshots remain unchanged. Refresh reads stored notifications; the Order page is authoritative.
