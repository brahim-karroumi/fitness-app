import Recepet from "../model/recepetSchema.js";

async function createRecepetion(req, res) {
    try {
        const { name, description } = req.body;

        console.log(name, description);
        if (!name || !description) {
            return res.status(400).json({ message: "Name and description are required" });
        }

        const coach = req.coach;
        const newRecepet = await Recepet.create({
            name,
            description,
            coachId: coach.id
        });

        return res.status(201).json({
            message: "Recipe created successfully",
            recipe: newRecepet
        });
    } catch (error) {
        console.error("Create recipe error:", error);

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: "Validation error",
                details: error.message
            });
        }

        return res.status(500).json({
            message: "Internal server error",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}

async function getRecepetions(req, res) {
    try {
        const recipes = await Recepet.find().populate({
            path: "coachId",
            select: "name email"
        });

        return res.status(200).json({
            count: recipes.length,
            recipes
        });
    } catch (error) {
        console.error("Get recipes error:", error);
        return res.status(500).json({
            message: "Internal server error",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}

async function updateRecepetion(req, res) {
    try {
        const { id } = req.params;
        const { name, description } = req.body;
        const coach = req.coach;

        const recipe = await Recepet.findById(id);
        if (!recipe) {
            return res.status(404).json({ message: "Recipe not found" });
        }

        if (recipe.coachId.toString() !== coach.id) {
            return res.status(403).json({ message: "Not authorized to update this recipe" });
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (description) updateData.description = description;

        const updatedRecipe = await Recepet.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        return res.status(200).json({
            message: "Recipe updated successfully",
            recipe: updatedRecipe
        });
    } catch (error) {
        console.error("Update recipe error:", error);

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: "Validation error",
                details: error.message
            });
        }

        if (error.name === 'CastError') {
            return res.status(400).json({ message: "Invalid recipe ID" });
        }

        return res.status(500).json({
            message: "Internal server error",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}

async function deleteRecepetion(req, res) {
    try {
        const { id } = req.params;
        const coach = req.coach;

        const recipe = await Recepet.findById(id);
        if (!recipe) {
            return res.status(404).json({ message: "Recipe not found" });
        }

        if (recipe.coachId.toString() !== coach.id) {
            return res.status(403).json({ message: "Not authorized to delete this recipe" });
        }

        await Recepet.findByIdAndDelete(id);

        return res.status(200).json({ message: "Recipe deleted successfully" });
    } catch (error) {
        console.error("Delete recipe error:", error);

        if (error.name === 'CastError') {
            return res.status(400).json({ message: "Invalid recipe ID" });
        }

        return res.status(500).json({
            message: "Internal server error",
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
}

export { createRecepetion, getRecepetions, updateRecepetion, deleteRecepetion };