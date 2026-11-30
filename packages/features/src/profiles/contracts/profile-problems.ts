import { defineProblems } from '../../contracts/api-problem.ts';

export const profileProblems = defineProblems({
  profileNotFound: {
    code: 'PROFILE_NOT_FOUND',
    message: 'This profile does not exist',
    statusCode: 404,
  },
});
