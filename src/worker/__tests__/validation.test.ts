import { describe, it, expect } from 'vitest';
import {
  validateCode,
  validateLanguage,
  validateSessionId,
  validateReviewRequest,
  validateFollowUpRequest,
} from '../validation';
import { ValidationError } from '../errors';

describe('Validation', () => {
  describe('validateCode', () => {
    it('should accept valid code', () => {
      expect(() => validateCode('const x = 1;', 1000)).not.toThrow();
    });

    it('should reject empty code', () => {
      expect(() => validateCode('', 1000)).toThrow(ValidationError);
      expect(() => validateCode('   ', 1000)).toThrow(ValidationError);
    });

    it('should reject code exceeding max length', () => {
      const longCode = 'x'.repeat(1001);
      expect(() => validateCode(longCode, 1000)).toThrow(ValidationError);
    });

    it('should reject non-string code', () => {
      expect(() => validateCode(null as any, 1000)).toThrow(ValidationError);
      expect(() => validateCode(123 as any, 1000)).toThrow(ValidationError);
    });
  });

  describe('validateLanguage', () => {
    it('should accept valid languages', () => {
      expect(() => validateLanguage('javascript')).not.toThrow();
      expect(() => validateLanguage('typescript')).not.toThrow();
      expect(() => validateLanguage('python')).not.toThrow();
    });

    it('should reject invalid languages', () => {
      expect(() => validateLanguage('invalid')).toThrow(ValidationError);
      expect(() => validateLanguage('')).toThrow(ValidationError);
    });

    it('should reject non-string language', () => {
      expect(() => validateLanguage(null as any)).toThrow(ValidationError);
    });
  });

  describe('validateSessionId', () => {
    it('should accept valid UUID', () => {
      const validUUID = '123e4567-e89b-12d3-a456-426614174000';
      expect(() => validateSessionId(validUUID)).not.toThrow();
    });

    it('should reject invalid UUID format', () => {
      expect(() => validateSessionId('not-a-uuid')).toThrow(ValidationError);
      expect(() => validateSessionId('123')).toThrow(ValidationError);
      expect(() => validateSessionId('')).toThrow(ValidationError);
    });
  });

  describe('validateReviewRequest', () => {
    it('should accept valid request', () => {
      const request = {
        code: 'const x = 1;',
        language: 'javascript',
      };
      expect(() => validateReviewRequest(request, 1000)).not.toThrow();
    });

    it('should accept request with sessionId', () => {
      const request = {
        code: 'const x = 1;',
        language: 'javascript',
        sessionId: '123e4567-e89b-12d3-a456-426614174000',
      };
      expect(() => validateReviewRequest(request, 1000)).not.toThrow();
    });

    it('should reject request without code', () => {
      const request = { language: 'javascript' };
      expect(() => validateReviewRequest(request, 1000)).toThrow(ValidationError);
    });

    it('should reject request without language', () => {
      const request = { code: 'const x = 1;' };
      expect(() => validateReviewRequest(request, 1000)).toThrow(ValidationError);
    });
  });

  describe('validateFollowUpRequest', () => {
    it('should accept valid request', () => {
      const request = {
        question: 'What does this do?',
        reviewId: '123e4567-e89b-12d3-a456-426614174000',
      };
      expect(() => validateFollowUpRequest(request)).not.toThrow();
    });

    it('should reject request without question', () => {
      const request = { reviewId: '123e4567-e89b-12d3-a456-426614174000' };
      expect(() => validateFollowUpRequest(request)).toThrow(ValidationError);
    });

    it('should reject request with empty question', () => {
      const request = {
        question: '',
        reviewId: '123e4567-e89b-12d3-a456-426614174000',
      };
      expect(() => validateFollowUpRequest(request)).toThrow(ValidationError);
    });

    it('should reject question exceeding max length', () => {
      const request = {
        question: 'x'.repeat(1001),
        reviewId: '123e4567-e89b-12d3-a456-426614174000',
      };
      expect(() => validateFollowUpRequest(request)).toThrow(ValidationError);
    });

    it('should reject invalid reviewId format', () => {
      const request = {
        question: 'What does this do?',
        reviewId: 'not-a-uuid',
      };
      expect(() => validateFollowUpRequest(request)).toThrow(ValidationError);
    });
  });
});
