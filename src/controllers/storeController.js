import supabase from "../db/index.js";

export const getOwnerStoresWithRatings = async (req, res) => {
  try {
    const ownerId = req.user?.id;
    if (!ownerId) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Owner ID not found in request",
      });
    }

    const { data: stores, error: storesError } = await supabase
      .from("stores")
      .select("id, name, email, address, created_at")
      .eq("owner_id", ownerId);

    if (storesError) throw storesError;
    if (!stores || stores.length === 0) {
      return res.json({
        resultCode: 0,
        resultData: [],
        resultMessage: "No stores found for this owner",
      });
    }

    const { data: ratings, error: ratingsError } = await supabase
      .from("ratings")
      .select("id, store_id, rating, user_id, created_at")
      .in(
        "store_id",
        stores.map((s) => s.id),
      );

    if (ratingsError) throw ratingsError;

    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("id, name, email, address");

    if (usersError) throw usersError;

    const resultData = stores.map((store) => {
      const storeRatings = ratings.filter((r) => r.store_id === store.id);

      const avgRating =
        storeRatings.length > 0
          ? storeRatings.reduce((sum, r) => sum + r.rating, 0) /
            storeRatings.length
          : 0;

      const usersForStore = storeRatings.map((r) => {
        const u = users.find((user) => user.id === r.user_id);
        return {
          name: u?.name || "N/A",
          email: u?.email || "N/A",
          address: u?.address || "N/A",
          ratedOn: r.rating,
        };
      });

      return {
        storeName: store.name,
        storeEmail: store.email,
        storeAddress: store.address,
        createdAt: store.created_at,
        avgRating: parseFloat(avgRating.toFixed(1)),
        users: usersForStore,
      };
    });

    return res.json({
      resultCode: 0,
      resultData,
      resultMessage: "Owner stores with ratings fetched successfully",
    });
  } catch (err) {
    console.error("Owner Stores API Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
    });
  }
};
