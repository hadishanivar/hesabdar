import {AxiosPromise} from 'axios'
import axios from 'axios'

declare const window: any;

// In the browser the API lives on the same origin as the UI (the backend
// serves frontend/dist), so relative URLs work on any server. The Electron
// build loads the UI from file:// and talks to the bundled local server.
const apiBase = (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:')
    ? 'http://localhost:5000/api'
    : '/api';

export class ApiRequest {
    constructor() {
    }

    public get<T>(controller: string, method: string, params: any = null) : AxiosPromise<T>{
        return axios.get<T>(apiBase + `/`+ controller + `/` + method, params
        );
    }
    public post<T>(controller: string, method: string, params: any = null) : AxiosPromise<T>{
        return axios.post<T>(apiBase + `/`+ controller + `/` + method, params
        );
    }

    public put<T>(controller: string, method: string, params: any = null) : AxiosPromise<T>{
        return axios.put<T>(apiBase + `/`+ controller + `/` + method, params
        );
    }

    public delete<T>(controller: string, method: string, id: number) : AxiosPromise<T>{
        return axios.delete(apiBase + `/`+ controller + `/` + method + `/` + id);
    }
}
