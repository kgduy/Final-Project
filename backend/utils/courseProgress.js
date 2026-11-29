/**
 * Calculate overall progress percentage from completed materials and submitted assignments.
 */
const calculateCourseProgress = ({
  totalMaterials = 0,
  completedMaterialsCount = 0,
  totalAssignments = 0,
  submittedAssignmentsCount = 0
}) => {
  const totalItems = totalMaterials + totalAssignments;
  if (totalItems === 0) return 0;
  const completedItems = Math.min(
    completedMaterialsCount + submittedAssignmentsCount,
    totalItems
  );
  return Math.round((completedItems / totalItems) * 100);
};

module.exports = { calculateCourseProgress };
