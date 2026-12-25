import type { ImageSource } from 'expo-image';

import type { FoodItem } from '@/types/models';

const SOUTH_VEG_PLATE = require('../../assets/images/meals/south-veg-plate.jpg') as ImageSource;
const NONVEG_PLATE = require('../../assets/images/meals/nonveg-plate.jpg') as ImageSource;
const PUREE_PREP = require('../../assets/images/meals/puree-prep.jpg') as ImageSource;
const FINGER_FOOD = require('../../assets/images/meals/finger-food.jpg') as ImageSource;

export function getMealImageSource(food: FoodItem): ImageSource {
  if (food.dietType === 'non_veg' || food.dietType === 'eggetarian') {
    return NONVEG_PLATE;
  }
  if (food.texture === 'finger_food') {
    return FINGER_FOOD;
  }
  if (food.texture === 'puree' || food.texture === 'liquid') {
    return PUREE_PREP;
  }
  if (food.regionTag === 'South India') {
    return SOUTH_VEG_PLATE;
  }
  return food.texture === 'family_meal' ? FINGER_FOOD : PUREE_PREP;
}

export function getMealPrepImageCaption(food: FoodItem): string {
  if (food.dietType === 'non_veg') return 'Soft shredded egg, fish, or chicken style baby serving';
  if (food.dietType === 'eggetarian') return 'Protein-rich well-cooked baby plate inspiration';
  if (food.texture === 'finger_food') {
    return 'Soft squishable finger pieces — always seated upright while eating';
  }
  if (food.texture === 'puree' || food.texture === 'liquid') {
    return 'Smooth lump-free puree texture — adjust thickness with warm water or milk';
  }
  if (food.regionTag === 'South India') {
    return 'Soft steamed South Indian style baby serving';
  }
  return 'Gentle mashed home-style baby bowl inspiration';
}
