import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

// Interfaces
import {
  IGroupCreatePayload,
  IGroupDetailResp,
  IGroupUpdatePayload,
  IGuestCreatePayload,
  IGuestCreateResp,
  IGuestDeleteResp,
  IGuestDetailResp,
  IGuestsResp,
  IQueryParamsGuests,
} from '@interfaces/guests.interface';
@Injectable()
export class GuestsService {
  private urlGuests: string = `${environment.endpointUrlApiCs}/guests`;
  private urlGuestsGroups: string = `${environment.endpointUrlApiCs}/groups`;

  constructor(private http: HttpClient) {}

  getAllGuests({
    limit = 10,
    page = 1,
    country,
    livingIn,
    from,
    to,
    groupType,
    continent,
    isFirstTime,
    hangOut,
    rating,
    region,
    ambassador,
    didTheyReq,
    gift,
    gender,
    gay,
    hometownState,
    livingInState,
    year,
    day,
    birthDate,
    platform,
  }: IQueryParamsGuests): Observable<IGuestsResp> {
    let params = new HttpParams().set('limit', String(limit)).set('page', String(page));

    if (country) params = params.set('country', country);
    if (livingIn) params = params.set('livingIn', livingIn);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    if (continent) params = params.set('continent', continent);
    if (isFirstTime !== undefined) params = params.set('isFirstTime', String(isFirstTime));
    if (hangOut !== undefined) params = params.set('hangOut', String(hangOut));
    if (rating !== undefined) params = params.set('rating', String(rating));
    if (region !== undefined) params = params.set('region', String(region));
    if (ambassador !== undefined) params = params.set('ambassador', String(ambassador));
    if (didTheyReq !== undefined) params = params.set('didTheyReq', String(didTheyReq));
    if (groupType !== undefined && groupType !== 'all-groups') params = params.set('groupType', String(groupType));
    if (groupType === 'all-groups') params = params.set('groupType', 'couple,family,friends');
    if (gift !== undefined) params = params.set('gift', String(gift));
    if (gender !== undefined) params = params.set('gender', String(gender));
    if (gay !== undefined) params = params.set('gay', String(gay));
    if (hometownState !== undefined) params = params.set('hometownState', hometownState);
    if (livingInState !== undefined) params = params.set('livingInState', livingInState);
    if (year !== undefined) params = params.set('year', String(year));
    if (day !== undefined) params = params.set('day', String(day));
    if (birthDate !== undefined) params = params.set('birthDate', String(birthDate));
    if (platform !== undefined) params = params.set('platform', String(platform));

    return this.http.get<IGuestsResp>(this.urlGuests, { params });
  }

  createNewGuest(payload: IGuestCreatePayload): Observable<IGuestCreateResp> {
    return this.http.post<IGuestCreateResp>(this.urlGuests, payload);
  }

  getGuestById(guestId: string): Observable<IGuestDetailResp> {
    return this.http.get<IGuestDetailResp>(`${this.urlGuests}/${guestId}`);
  }

  updateGuestById(guestId: string, guest: IGuestCreatePayload): Observable<IGuestCreateResp> {
    return this.http.put<IGuestCreateResp>(`${this.urlGuests}/${guestId}`, guest);
  }

  removeGuestById(guestId: string): Observable<IGuestDeleteResp> {
    return this.http.delete<IGuestDeleteResp>(`${this.urlGuests}/${guestId}`);
  }

  // GROUPS
  getGroupById(groupId: string): Observable<IGroupDetailResp> {
    return this.http.get<IGroupDetailResp>(`${this.urlGuestsGroups}/${groupId}`);
  }

  createNewGroup(payload: IGroupCreatePayload): Observable<IGuestCreateResp> {
    return this.http.post<IGuestCreateResp>(this.urlGuestsGroups, payload);
  }

  updateGroupById(groupId: string, group: IGroupUpdatePayload): Observable<IGuestCreateResp> {
    return this.http.put<IGuestCreateResp>(`${this.urlGuestsGroups}/${groupId}`, group);
  }

  removeGroupById(groupId: string): Observable<IGuestDeleteResp> {
    return this.http.delete<IGuestDeleteResp>(`${this.urlGuestsGroups}/${groupId}`);
  }
}
