import supabase from "../db/index.js";
import bcrypt from "bcrypt";
import { validatePassword } from "../utils/validators.js";

export const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        resultCode: 1,
        resultData: null,
        resultMessage: "Old and new password required",
      });
    }

    if (!validatePassword(newPassword)) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage:
          "Password must be 8–16 chars, include at least 1 uppercase & 1 special character",
      });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("id, password")
      .eq("id", userId)
      .single();

    if (error || !user) {
      return res.status(404).json({
        resultCode: 1,
        resultMessage: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Old password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword, updated_at: new Date() })
      .eq("id", userId);

    if (updateError) {
      return res.status(500).json({
        resultCode: 1,
        resultMessage: "Error updating password",
      });
    }

    return res.json({
      resultCode: 0,
      resultMessage: "Password updated successfully",
    });
  } catch (err) {
    console.error("Password Update Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
    });
  }
};

export const getStores = async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: stores, error } = await supabase
      .from("stores")
      .select("id, name, address");

    if (error) {
      return res.status(500).json({
        resultCode: 1,
        resultMessage: "Error fetching stores",
      });
    }

    if (!stores || stores.length === 0) {
      return res.json({
        resultCode: 0,
        resultData: [],
        resultMessage: "No stores found",
      });
    }

    const { data: ratings, error: ratingsError } = await supabase
      .from("ratings")
      .select("store_id, user_id, rating");

    if (ratingsError) {
      return res.status(500).json({
        resultCode: 1,
        resultMessage: "Error fetching ratings",
      });
    }

    const resultDataResponse = stores.map((store) => {
      const storeRatings = ratings.filter((r) => r.store_id === store.id);

      const avgRating =
        storeRatings.length > 0
          ? storeRatings.reduce((sum, r) => sum + r.rating, 0) /
            storeRatings.length
          : 0;

      const userRating =
        storeRatings.find((r) => r.user_id === userId)?.rating || null;

      return {
        ...store,
        avgRating: parseFloat(avgRating.toFixed(1)),
        userRating,
      };
    });

    return res.json({
      resultCode: 0,
      resultData: resultDataResponse,
      resultMessage: "Stores fetched successfully",
    });
  } catch (err) {
    console.error("Get Stores Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
    });
  }
};

export const rateStore = async (req, res) => {
  try {
    const userId = req.user.id;
    const { storeId } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Rating must be between 1 and 5",
      });
    }

    const { data: existing, error: fetchError } = await supabase
      .from("ratings")
      .select("id")
      .eq("user_id", userId)
      .eq("store_id", storeId)
      .single();

    if (fetchError && fetchError.code !== "PGRST116") {
      return res.status(500).json({
        resultCode: 1,
        resultMessage: "Error checking rating",
      });
    }

    if (existing) {
      const { error: updateError } = await supabase
        .from("ratings")
        .update({ rating, updated_at: new Date() })
        .eq("id", existing.id);

      if (updateError) {
        return res.status(500).json({
          resultCode: 1,
          resultMessage: "Error updating rating",
        });
      }

      return res.json({
        resultCode: 0,
        resultMessage: "Rating updated successfully",
      });
    } else {
      const { error: insertError } = await supabase.from("ratings").insert([
        {
          user_id: userId,
          store_id: storeId,
          rating,
        },
      ]);

      if (insertError) {
        return res.status(500).json({
          resultCode: 1,
          resultMessage: "Error submitting rating",
        });
      }

      return res.json({
        resultCode: 0,
        resultMessage: "Rating submitted successfully",
      });
    }
  } catch (err) {
    console.error("Rate Store Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
    });
  }
};
