import supabase from "../db/index.js";
import bcrypt from "bcrypt";
import {
  validateEmail,
  validatePassword,
  validateName,
  validateAddress,
} from "../utils/validators.js";

export const addUser = async (req, res) => {
  try {
    const { name, email, password, address, role, store } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Name, email, password, and role are required",
      });
    }

    if (!validateName(name)) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Name must be 20–60 characters",
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Invalid email format",
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage:
          "Password must be 8–16 chars, include at least 1 uppercase & 1 special character",
      });
    }

    if (address && !validateAddress(address)) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Address must be <= 400 characters",
      });
    }

    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .single();

    if (existingUser) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Email already registered",
      });
    }

    const { data: roleData, error: roleError } = await supabase
      .from("roles")
      .select("id")
      .eq("name", role)
      .single();

    if (roleError || !roleData) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Invalid role",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data: newUser, error: userError } = await supabase
      .from("users")
      .insert([
        {
          name,
          email,
          password: hashedPassword,
          address,
          role_id: roleData.id,
        },
      ])
      .select("id, name, email, role_id")
      .single();

    if (userError || !newUser) {
      return res.status(500).json({
        resultCode: 1,
        resultMessage: "Error creating user",
      });
    }

    if (role === "store_owner") {
      if (!store || !store.name || !store.email) {
        await supabase.from("users").delete().eq("id", newUser.id);
        return res.status(400).json({
          resultCode: 1,
          resultMessage: "Store details are required for store_owner",
        });
      }

      const { data: newStore, error: storeError } = await supabase
        .from("stores")
        .insert([
          {
            name: store.name,
            email: store.email,
            address: store.address || "",
            owner_id: newUser.id,
          },
        ])
        .select("id, name, email, address")
        .single();

      if (storeError) {
        await supabase.from("users").delete().eq("id", newUser.id);
        return res.status(500).json({
          resultCode: 1,
          resultMessage:
            storeError.message || "Error creating store for store_owner",
        });
      }

      return res.json({
        resultCode: 0,
        resultData: { user: newUser, store: newStore },
        resultMessage: "Store owner and store created successfully",
      });
    }

    return res.json({
      resultCode: 0,
      resultData: { user: newUser },
      resultMessage: "User created successfully",
    });
  } catch (err) {
    console.error("Add User Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
    });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from("users")
      .select(`id,name,email,address, role:roles(name),created_at`);

    if (error) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: error.message || "Error fetching users",
      });
    }

    const { data: stores, error: storeError } = await supabase.from("stores")
      .select(`
        id,
        owner_id,
        ratings!inner(rating)
      `);

    if (storeError) {
      return res.status(400).json({
        resultCode: 1,
        resultMessage: storeError.message || "Error fetching stores",
      });
    }

    const usersWithAvgRating = users.map((user) => {
      const userStores = stores.filter((store) => store.owner_id === user.id);

      const allRatings = userStores.flatMap((store) =>
        store.ratings.map((r) => r.rating),
      );
      const avgRating = allRatings.length
        ? Number(
            (
              allRatings.reduce((sum, r) => sum + r, 0) / allRatings.length
            ).toFixed(1),
          )
        : null;

      return { ...user, avgRating };
    });

    return res.status(200).json({
      resultCode: 0,
      resultData: usersWithAvgRating,
      resultMessage: "Users fetched successfully",
    });
  } catch (err) {
    console.error("Get Users Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
      resultData: null,
    });
  }
};

export const getStores = async (req, res) => {
  try {
    const { data: stores, error } = await supabase.from("stores").select(`
        id,
        name,
        email,
        address,
        created_at,
        owner:users(id, name, email),
        ratings(rating)
      `);

    if (error) {
      return res.status(500).json({
        resultCode: 1,
        resultMessage: error.message || "Error fetching stores",
        resultData: null,
      });
    }

    const storesWithAvgRating = stores.map((store) => {
      let avgRating = null;
      if (store.ratings && store.ratings.length > 0) {
        const total = store.ratings.reduce((acc, r) => acc + r.rating, 0);
        avgRating = parseFloat((total / store.ratings.length).toFixed(1));
      }
      const { ratings, ...rest } = store;
      return { ...rest, avgRating };
    });

    return res.json({
      resultCode: 0,
      resultData: storesWithAvgRating,
      resultMessage: "Stores fetched successfully",
    });
  } catch (err) {
    console.error("Get Stores Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
      resultData: null,
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();

    const { count: totalUsers, error: userErr } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true });
    if (userErr) throw userErr;

    const { count: totalStores, error: storeErr } = await supabase
      .from("stores")
      .select("*", { count: "exact", head: true });
    if (storeErr) throw storeErr;

    const { count: totalRatings, error: ratingErr } = await supabase
      .from("ratings")
      .select("*", { count: "exact", head: true });
    if (ratingErr) throw ratingErr;

    const { data: ratingsData, error: ratingsDataErr } = await supabase
      .from("ratings")
      .select("rating, created_at")
      .gte("created_at", `${currentYear}-01-01`)
      .lte("created_at", `${currentYear}-12-31`);
    if (ratingsDataErr) throw ratingsDataErr;

    const monthlyRatings = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(currentYear, i).toLocaleString("en-US", {
        month: "short",
      }),
      r1: 0,
      r2: 0,
      r3: 0,
      r4: 0,
      r5: 0,
    }));

    ratingsData.forEach((r) => {
      const date = new Date(r.created_at);
      const monthIndex = date.getMonth();
      if (r.rating >= 1 && r.rating <= 5) {
        monthlyRatings[monthIndex][`r${r.rating}`]++;
      }
    });

    return res.json({
      resultCode: 0,
      resultMessage: "Dashboard stats fetched successfully",
      resultData: {
        totalUsers,
        totalStores,
        totalRatings,
        monthlyRatings,
      },
    });
  } catch (err) {
    console.error("Dashboard Stats Error:", err);
    return res.status(500).json({
      resultCode: 1,
      resultMessage: "Internal Server Error",
      resultData: null,
    });
  }
};
