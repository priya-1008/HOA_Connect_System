const User = require("../../models/User");

exports.getProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const profile = await User.findById(userId).select("-password");

    res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const {
      name,
      email,
      phoneNo,
      houseNumber,
      residentType,
      familyMembers,
      vehicles,
    } = req.body;

    const updates = {
      name,
      email,
      phoneNo,
      houseNumber,
      updatedAt: Date.now(),
    };
    if (["owner", "tenant"].includes(residentType)) {
      updates.residentType = residentType;
    }
    if (Array.isArray(familyMembers)) {
      updates.familyMembers = familyMembers
        .filter((m) => m && m.name)
        .map((m) => ({
          name: String(m.name).trim(),
          relation: String(m.relation || "").trim(),
          age: m.age ? Number(m.age) : undefined,
        }));
    }
    if (Array.isArray(vehicles)) {
      updates.vehicles = vehicles
        .filter((v) => v && v.number)
        .map((v) => ({
          number: String(v.number).trim().toUpperCase(),
          type: String(v.type || "Car").trim(),
        }));
    }

    const updatedProfile = await User.findByIdAndUpdate(
      userId,
      updates,
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: updatedProfile,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
