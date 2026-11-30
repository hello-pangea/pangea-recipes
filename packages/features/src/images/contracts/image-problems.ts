import { defineProblems } from '../../contracts/api-problem.ts';

export const imageProblems = defineProblems({
  imageUnreadable: {
    code: 'IMAGE_UNREADABLE',
    message: 'That file is not an image we can read. Try a JPEG, PNG, or WebP.',
    statusCode: 400,
  },
});
