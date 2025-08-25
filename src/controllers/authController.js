import supabase from "../db/index.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import {
  validateEmail,
  validatePassword,
  validateName,
  validateAddress,
} from "../utils/validators.js";

export const registerUser = async (req, res) => {
  const { name, email, password, address, role } = req.body;

  if (!validateName(name)) {
    return res.status(400).json({
      resultCode: 1,
      resultData: null,
      resultMessage: "Invalid name",
    });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({
      resultCode: 1,
      resultData: null,
      resultMessage: "Invalid email",
    });
  }

  if (!validatePassword(password)) {
    return res.status(400).json({
      resultCode: 1,
      resultData: null,
      resultMessage: "Invalid password",
    });
  }

  if (!validateAddress(address)) {
    return res.status(400).json({
      resultCode: 1,
      resultData: null,
      resultMessage: "Invalid address",
    });
  }

  try {
    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .single();

    console.log("1");

    if (existingUser) {
      return res.status(409).json({
        resultCode: 1,
        resultData: null,
        resultMessage: "Email already registered",
      });
    }
    console.log("2");

    const { data: roleData, error: roleError } = await supabase
      .from("roles")
      .select("id")
      .eq("name", role)
      .single();

    console.log("Role query result:", roleData, roleError);

    if (roleError || !roleData) {
      return res.status(400).json({
        resultCode: 1,
        resultData: null,
        resultMessage: "Invalid role",
      });
    }

    console.log("3");

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data, error } = await supabase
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
      .select("*")
      .single();
    console.log("4");

    if (error) throw error;
    console.log("5");

    res.status(201).json({
      resultCode: 0,
      resultData: {
        user: {
          userId: data.id,
          email: data.email,
          roleType: role,
        },
      },
      resultMessage: "Registration successful. Please login to continue.",
    });
    console.log("6");
  } catch (error) {
    res.status(500).json({
      resultCode: 1,
      resultMessage: `Registration failed: ${error}`,
    });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const { data: userData, error } = await supabase
      .from("users")
      .select("*, roles(name)")
      .eq("email", email)
      .single();

    if (error || !userData)
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Invalid credentials",
      });

    const match = await bcrypt.compare(password, userData.password);
    if (!match)
      return res.status(400).json({
        resultCode: 1,
        resultMessage: "Invalid credentials password not match",
      });

    const { password: _, roles, ...rest } = userData;
    const user = { ...rest, role: roles.name };

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    res.json({
      resultCode: 0,
      resultData: { user, token },
      resultMessage: "Login successful",
    });
  } catch (error) {
    res.status(500).json({
      resultCode: 1,
      resultMessage: `Login failed: ${error}`,
    });
  }
};
