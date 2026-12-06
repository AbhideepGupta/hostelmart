import Listing from "../model/listingModel.js";

export const createListing = async (req, res, next) => {
  try {
    const { title, description, price, isLend } = req.body;

    const listing = new Listing({
      title,
      description,
      price,
      isLend,
      owner: req.user._id,
    });

    await listing.save();
    return res.status(201).json(listing);
  } catch (error) {
    return next(error);
  }
};

export const getListings = async (req, res, next) => {
  try {
    // Public feed exposes only owner display name and _id, never email or private fields
    const listings = await Listing.find()
      .sort({ createdAt: -1 })
      .populate("owner", "name");
    return res.json(listings);
  } catch (error) {
    return next(error);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await listing.deleteOne();
    return res.json({ message: "Listing removed" });
  } catch (error) {
    return next(error);
  }
};
