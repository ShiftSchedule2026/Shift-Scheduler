import { type MyMembershipsResponse, myMembershipsResponseSchema } from '@app/contracts';
import { listMyMemberships } from '@app/db';
import { Controller, Get } from '@nestjs/common';
import { Endpoint } from '../http/endpoint.js';
import { SignedIn } from './access.js';
import { CurrentPerson, type SignedInPerson } from './caller.js';

/** What a person can ask before they choose a company. */
@Controller('me')
export class MeController {
  @Get('memberships')
  @SignedIn()
  @Endpoint({ response: myMembershipsResponseSchema })
  async memberships(@CurrentPerson() { personId }: SignedInPerson): Promise<MyMembershipsResponse> {
    return { data: await listMyMemberships(personId), nextCursor: null };
  }
}
