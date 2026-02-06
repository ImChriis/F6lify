const tauriCore = window.__TAURI__?.core;

export async function searchDeezer(query){
    try{
        if (!tauriCore?.invoke) {
            throw new Error('Tauri core API not available');
        }

        const data = await tauriCore.invoke('search_deezer', { query });

        console.log('Deezer API response:', data);

        return data.data.map(track => ({
            id: track.id,
            title: track.title,
            artist: track.artist.name,
            album: track.album.title,
            cover: track.album.cover_medium,
            duration: track.duration,
            url: track.preview,
            type: 'streaming'
        }));
    } catch (error){
        console.error('Error searching Deezer:', error);
        return[];
    }
}