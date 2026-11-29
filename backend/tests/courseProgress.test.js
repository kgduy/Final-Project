const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateCourseProgress } = require('../utils/courseProgress');

test('calculateCourseProgress returns 0 when course has no items', () => {
  assert.equal(
    calculateCourseProgress({
      totalMaterials: 0,
      completedMaterialsCount: 0,
      totalAssignments: 0,
      submittedAssignmentsCount: 0
    }),
    0
  );
});

test('calculateCourseProgress computes rounded percentage across materials and assignments', () => {
  assert.equal(
    calculateCourseProgress({
      totalMaterials: 3,
      completedMaterialsCount: 1,
      totalAssignments: 2,
      submittedAssignmentsCount: 1
    }),
    40
  );
});

test('calculateCourseProgress caps progress at 100 percent', () => {
  assert.equal(
    calculateCourseProgress({
      totalMaterials: 2,
      completedMaterialsCount: 3,
      totalAssignments: 1,
      submittedAssignmentsCount: 2
    }),
    100
  );
});
