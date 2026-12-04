-- Query to provide a list of users in descending order of their joining date and ascending order of IDs
-- Alongside their last order and last created cart
SELECT
    u.Id, u.FullName, u.Email, u.PhoneNumber,
    CAST(u.CreatedOn AS date) AS UserJoiningDate,
    CAST(lastOrder.CreatedOn AS date) AS LastOrderDate,
    CAST(lastCart.CreatedOn AS date) AS MostRecentCartCreatedDate
FROM dbo.Core_User AS u
OUTER APPLY
(
    SELECT TOP (1)
        o.CreatedOn
    FROM dbo.Orders_Order AS o
    WHERE o.CustomerId = u.Id
      AND o.TenantId = u.TenantId
    ORDER BY o.CreatedOn DESC, o.Id DESC
) AS lastOrder
OUTER APPLY
(
    SELECT TOP (1)
        c.CreatedOn
    FROM dbo.ShoppingCart_Cart AS c
    WHERE c.CustomerId = u.Id
      AND c.TenantId = u.TenantId
    ORDER BY c.CreatedOn DESC, c.Id DESC
) AS lastCart
WHERE u.PhoneNumber IS NOT NULL
ORDER BY UserJoiningDate DESC, u.Id ASC;